const express = require('express');
const mongoose = require('mongoose');
const { createClient } = require('redis');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Redis Client ---
const client = createClient({ url: 'redis://redis:6379' });
client.on('error', (err) => console.error(' Redis Client Error:', err));

// --- MongoDB Setup ---
mongoose.connect('mongodb://mongo:27017/mydatabase', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

mongoose.connection.on('connected', () => {
  console.log(' Connected to MongoDB');
});
mongoose.connection.on('error', (err) => {
  console.error(' MongoDB connection error:', err);
});

// --- Define a Mongoose Schema ---
const visitSchema = new mongoose.Schema({
  count: { type: Number, default: 0 },
});

const Visit = mongoose.model('Visit', visitSchema);

// --- Start Function ---
async function start() {
  try {
    await client.connect();
    console.log(' Connected to Redis');

    // Route
    app.get('/', async (req, res) => {
      try {
        // Increment Redis counter
        const count = await client.incr('counter');

        // Update MongoDB record
        let visit = await Visit.findOne();
        if (!visit) visit = new Visit({ count });
        else visit.count = count;
        await visit.save();

        res.send(`Visits logged: ${count}`);
      } catch (err) {
        console.error(' Error handling request:', err);
        res.status(500).send('Error communicating with Redis or MongoDB');
      }
    });

    // Start server
    app.listen(PORT, () => {
      console.log(` Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error(' Failed to connect to Redis:', err);
  }
}

start();
