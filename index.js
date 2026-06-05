import express from 'express';
const app = express();
app.use(express.json());
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

const hostname = '4.224.186.213';
const port = 80;

let register = [];
let auth = [];
let logs = [];
let notifications = [
    { id: 1, type: 'result', message: 'external project service', timestamp: Date.now() },
    { id: 2, type: 'placement', message: 'projext service update', timestamp: Date.now() },
    { id: 3, type: 'event', message: 'mid-exam schedule', timestamp: Date.now() }
];
const DEFAULT_EXPIRES_IN = 1743574344;

const ALLOWED_LEVELS = ['debug', 'info', 'error', 'warn', 'fatal'];
const GENERAL_PACKAGES = ['cache', 'controller', 'cron_job', 'db', 'domain', 'handler', 'repository', 'route', 'service'];
const FRONTEND_ONLY = ['api', 'component', 'hook', 'page', 'style', 'state'];
const BACKEND_ONLY = ['auth', 'config', 'middleware', 'utils'];
const ALLOWED_PACKAGES = [...GENERAL_PACKAGES, ...FRONTEND_ONLY, ...BACKEND_ONLY];

app.get('/evaluation-service/register', (req, res) => {
    return res.json(register);
});

app.get('/evaluation-service/register/:id', (req, res) => {
    const record = register.find((item) => item.id === Number(req.params.id));
    if (!record) return res.status(404).json({ error: 'Record not found' });
    return res.json(record);
});

app.post('/evaluation-service/register', (req, res) => {
    const { email, name, mobileno, githubusername, rollno, acesscode } = req.body;
    if (!email || !name || !mobileno || !githubusername || !rollno || !acesscode) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    const clientid = `client-${Date.now()}`;
    const clientsecret = Math.random().toString(36).slice(2, 10);
    const newRegister = {
        id: register.length ? Math.max(...register.map((item) => item.id)) + 1 : 1,
        email,
        name,
        mobileno,
        githubusername,
        rollno,
        acesscode,
        clientid,
        clientsecret
    };
    register.push(newRegister);
    return res.status(201).json({ email, name, rollno, acesscode, clientid, clientsecret });
});

app.put('/evaluation-service/register/:id', (req, res) => {
    const record = register.find((item) => item.id === Number(req.params.id));
    if (!record) return res.status(404).json({ error: 'Record not found' });
    const { email, name, mobileno, githubusername, rollno, acesscode } = req.body;
    if (!email || !name || !mobileno || !githubusername || !rollno || !acesscode) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    Object.assign(record, { email, name, mobileno, githubusername, rollno, acesscode });
    return res.json(record);
});

app.delete('/evaluation-service/register/:id', (req, res) => {
    const index = register.findIndex((item) => item.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ error: 'Record not found' });
    const deleted = register.splice(index, 1)[0];
    return res.json(deleted);
});

app.get('/evaluation-service/auth', (req, res) => {
    return res.json(auth);
});

app.post('/evaluation-service/logs', (req, res) => {
    const { stack, level, package: pkg, message } = req.body || {};

    if (!stack || !level || !pkg || typeof message === 'undefined') {
        return res.status(400).json({ error: 'Missing required fields: stack, level, package, message' });
    }

    const stackLower = String(stack).toLowerCase();
    if (stackLower !== 'frontend' && stackLower !== 'backend') {
        return res.status(400).json({ error: 'Invalid stack. Must be "frontend" or "backend"' });
    }

    const levelLower = String(level).toLowerCase();
    if (!ALLOWED_LEVELS.includes(levelLower)) {
        return res.status(400).json({ error: `Invalid level. Allowed: ${ALLOWED_LEVELS.join(', ')}` });
    }

    const pkgStr = String(pkg);
    if (!ALLOWED_PACKAGES.includes(pkgStr)) {
        return res.status(400).json({ error: `Invalid package. Allowed: ${ALLOWED_PACKAGES.join(', ')}` });
    }

    if (stackLower === 'frontend' && BACKEND_ONLY.includes(pkgStr)) {
        return res.status(400).json({ error: `Package '${pkgStr}' is backend-only and cannot be used with stack 'frontend'` });
    }
    if (stackLower === 'backend' && FRONTEND_ONLY.includes(pkgStr)) {
        return res.status(400).json({ error: `Package '${pkgStr}' is frontend-only and cannot be used with stack 'backend'` });
    }

    if (typeof message !== 'string') {
        return res.status(400).json({ error: 'message must be a string in the format "recieved <type>, expected <type>"' });
    }

    // Accept both 'received' and common misspelling 'recieved'
    const m = message.match(/rec(?:ei|ie)ved\s+(\w+),\s*expected\s+(\w+)/i);
    if (!m) {
        return res.status(400).json({ error: 'message must match "recieved <type>, expected <type>"' });
    }

    const receivedType = m[1].toLowerCase();
    const expectedType = m[2].toLowerCase();

    // enforce expected to be bool/boolean per requirement
    if (expectedType !== 'bool' && expectedType !== 'boolean') {
        return res.status(400).json({ error: 'expected type must be "bool" or "boolean"' });
    }

    const logId = logs.length ? Math.max(...logs.map(l => l.logId)) + 1 : 1;
    const entry = { logId, stack: stackLower, level: levelLower, package: pkgStr, message, receivedType, expectedType, timestamp: Date.now() };
    logs.push(entry);

    return res.status(201).json({ logId, message: 'Log recorded' });
});

app.get('/evaluation-service/notifications', (req, res) => {
    return res.json(notifications);
});

app.post('/evaluation-service/auth', (req, res) => {
    const { email, name, rollno, acesscode, clientId, clientsecret } = req.body;
    const clientid = clientId || req.body.clientid;
    if (!email || !name || !rollno || !acesscode || !clientid || !clientsecret) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    const tokenType = 'Bearer';
    const accessToken = Math.random().toString(36).slice(2, 18);
    const expiresIn = DEFAULT_EXPIRES_IN;
    auth.push({ email, name, rollno, acesscode, clientid, clientsecret, accessToken, expiresIn });
    return res.status(200).json({
        'token-type': tokenType,
        'access-token': accessToken,
        'expires-in': expiresIn
    });
});

app.listen(port, hostname, () => {
    console.log(`server is running at http://${hostname}/evaluation-service/`);
});

// Logs CRUD
app.get('/evaluation-service/logs', (req, res) => {
    return res.json(logs);
});

app.get('/evaluation-service/logs/:id', (req, res) => {
    const id = Number(req.params.id);
    const item = logs.find(l => l.logId === id);
    if (!item) return res.status(404).json({ error: 'Log not found' });
    return res.json(item);
});

app.put('/evaluation-service/logs/:id', (req, res) => {
    const id = Number(req.params.id);
    const item = logs.find(l => l.logId === id);
    if (!item) return res.status(404).json({ error: 'Log not found' });
    const { stack, level, package: pkg, message } = req.body || {};
    if (stack) item.stack = String(stack).toLowerCase();
    if (level) item.level = String(level).toLowerCase();
    if (pkg) item.package = String(pkg);
    if (message) item.message = String(message);
    return res.json(item);
});

app.delete('/evaluation-service/logs/:id', (req, res) => {
    const id = Number(req.params.id);
    const idx = logs.findIndex(l => l.logId === id);
    if (idx === -1) return res.status(404).json({ error: 'Log not found' });
    const removed = logs.splice(idx, 1)[0];
    return res.json(removed);
});

// Notifications CRUD
app.post('/evaluation-service/notifications', (req, res) => {
    const { type, message, timestamp } = req.body || {};
    if (!type || typeof message === 'undefined') return res.status(400).json({ error: 'Missing type or message' });
    const id = notifications.length ? Math.max(...notifications.map(n => n.id)) + 1 : 1;
    const entry = { id, type: String(type), message: String(message), timestamp: timestamp ? Number(timestamp) : Date.now() };
    notifications.push(entry);
    return res.status(201).json(entry);
});

app.get('/evaluation-service/notifications/:id', (req, res) => {
    const id = Number(req.params.id);
    const item = notifications.find(n => n.id === id);
    if (!item) return res.status(404).json({ error: 'Notification not found' });
    return res.json(item);
});

app.put('/evaluation-service/notifications/:id', (req, res) => {
    const id = Number(req.params.id);
    const item = notifications.find(n => n.id === id);
    if (!item) return res.status(404).json({ error: 'Notification not found' });
    const { type, message, timestamp } = req.body || {};
    if (type) item.type = String(type);
    if (message) item.message = String(message);
    if (timestamp) item.timestamp = Number(timestamp);
    return res.json(item);
});

app.delete('/evaluation-service/notifications/:id', (req, res) => {
    const id = Number(req.params.id);
    const idx = notifications.findIndex(n => n.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Notification not found' });
    const removed = notifications.splice(idx, 1)[0];
    return res.json(removed);
});