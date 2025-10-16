const {Client} = require('pg');
const express = require('express');
const bodyParser = require('body-parser');
const app = express();
const port = 3000;
const cors = require('cors');
require('dotenv').config();
const client = require('./dbConnect');
const {createEvent,createUser,registerForEvent,cancelRegistration,registerUserForEvent,listUpcomingEvents,getEventStats} = require('./controller');

app.use(express.json());
app.use(cors());    





client.connect()
    .then(() => console.log('Connected to PostgreSQL'))
    .catch(err => console.error('Connection error', err.stack));

app.post('/createEvent',createEvent);
app.post('/createUser', createUser);

app.post('/register', registerUserForEvent);
app.delete('/cancelregistration', cancelRegistration);

app.get('/events/upcoming', listUpcomingEvents);
app.get('/events/:event_id/stats', getEventStats);
app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
})