const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const puerto = 3000;
app.use(express.json());

app.use('/css', express.static(path.join(__dirname, 'css')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

function leerDatos() {
    try {
        const data = fs.readFileSync('cuentas.json', 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

function guardarDatos(datos) {
    fs.writeFileSync('cuentas.json', JSON.stringify(datos, null, 2));
}

app.get('/clientes', (req, res) => {
    const clientes = leerDatos();
    res.json(clientes);
});

app.get('/clientes/con-rut', (req, res) => {
    const clientes = leerDatos();
    const clientesConRut = clientes.filter(c => c.tieneCuentaRut === true);
    res.json(clientesConRut);
});

app.post('/clientes/nuevo-rut', (req, res) => {
    const { rut, nombre } = req.body;
    const clientes = leerDatos();
    
    if (clientes.find(c => c.rut === rut)) {
        return res.status(400).send("El cliente ya existe");
    }

    const nuevoCliente = {
        rut: rut,
        nombre: nombre,
        tieneCuentaRut: true,
        cuentasAhorro: []
    };
    
    clientes.push(nuevoCliente);
    guardarDatos(clientes);
    res.send("Cliente agregado con éxito (Cuenta RUT)");
});

app.post('/clientes/nuevo-ahorro', (req, res) => {
    const { rut, nombre, cuentaAhorro } = req.body;
    const clientes = leerDatos();
    
    if (clientes.find(c => c.rut === rut)) {
        return res.status(400).send("El cliente ya existe");
    }

    const nuevoCliente = {
        rut: rut,
        nombre: nombre,
        tieneCuentaRut: false,
        cuentasAhorro: [cuentaAhorro]
    };
    
    clientes.push(nuevoCliente);
    guardarDatos(clientes);
    res.send("Cliente agregado con éxito (Cuenta de AHORRO)");
});

app.put('/clientes/agregar-rut', (req, res) => {
    const { rut } = req.body;
    const clientes = leerDatos();
    
    const cliente = clientes.find(c => c.rut === rut);
    if (!cliente) return res.status(404).send("Cliente no encontrado");
    if (cliente.tieneCuentaRut) return res.status(400).send("El cliente ya tiene Cuenta RUT");

    cliente.tieneCuentaRut = true;
    guardarDatos(clientes);
    res.send("Cuenta RUT agregada al cliente");
});

app.put('/clientes/agregar-ahorro', (req, res) => {
    const { rut, cuentaAhorro } = req.body;
    const clientes = leerDatos();
    
    const cliente = clientes.find(c => c.rut === rut);
    if (!cliente) return res.status(404).send("Cliente no encontrado");

    cliente.cuentasAhorro.push(cuentaAhorro);
    guardarDatos(clientes);
    res.send("Cuenta de AHORRO agregada al cliente");
});

function verificarCuentasVacias(cliente) {
    return (cliente.tieneCuentaRut === false && cliente.cuentasAhorro.length === 0);
}

app.delete('/clientes/:rut', (req, res) => {
    const { rut } = req.params;
    let clientes = leerDatos();
    
    clientes = clientes.filter(c => c.rut !== rut);
    
    guardarDatos(clientes);
    res.send("Cliente eliminado por completo");
});

app.delete('/clientes/:rut/rut', (req, res) => {
    const { rut } = req.params;
    const clientes = leerDatos();
    
    const indice = clientes.findIndex(c => c.rut === rut);
    if (indice === -1) return res.status(404).send("Cliente no encontrado");

    clientes[indice].tieneCuentaRut = false;

    if (verificarCuentasVacias(clientes[indice])) {
        clientes.splice(indice, 1);
        guardarDatos(clientes);
        return res.send("Cuenta RUT eliminada. Cliente eliminado por no tener más cuentas.");
    }

    guardarDatos(clientes);
    res.send("Cuenta RUT eliminada con éxito");
});

app.delete('/clientes/:rut/ahorro/:cuentaAhorro', (req, res) => {
    const { rut, cuentaAhorro } = req.params;
    const clientes = leerDatos();
    
    const indice = clientes.findIndex(c => c.rut === rut);
    if (indice === -1) return res.status(404).send("Cliente no encontrado");

    clientes[indice].cuentasAhorro = clientes[indice].cuentasAhorro.filter(cuenta => cuenta !== cuentaAhorro);

    if (verificarCuentasVacias(clientes[indice])) {
        clientes.splice(indice, 1);
        guardarDatos(clientes);
        return res.send("Cuenta AHORRO eliminada. Cliente eliminado por no tener más cuentas.");
    }

    guardarDatos(clientes);
    res.send("Cuenta de AHORRO eliminada con éxito");
});

app.listen(puerto, () => {
    console.log(`Servidor de BancoEstado corriendo en http://localhost:${puerto}`);
});
