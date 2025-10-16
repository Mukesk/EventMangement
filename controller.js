
const client = require('./dbConnect');

const createEvent = async (req, res) => {
  try {
    const { title, capacity, location, datetime } = req.body;


    if (!title || !capacity || !location || !datetime) {
      return res.status(400).json({ error: "Missing parameter" });
    }

    const query = `
      INSERT INTO events (title, event_datetime, location, capacity)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `
    const values = [title, datetime, location, capacity]

    const result = await client.query(query, values)

    res.status(201).json({
      message: "Event created successfully",
      event: result.rows[0],
    })

  } catch (error) {
    console.error("Error in creating event:", error);
    res.status(500).json({ error: "Internal  Server Error" })
  }
}





const registerForEvent = async (req, res) => {
  try {
    const { user_id, event_id } = req.body
   

        if (!user_id || !event_id) {
      return res.status(400).json({ error: "Missing user_id or event_id" });
    }

    const eventResult = await client.query("SELECT * FROM events WHERE id = $1", [event_id]);
    if (eventResult.rows.length === 0) {
      return res.status(404).json({ error: "Event not found" });
    }

    const event = eventResult.rows[0];
        const now = new Date();


    if (new Date(event.event_datetime) < now) {
      return res.status(400).json({ error: "Cannot register for past events" });
    }


    const duplicateCheck = await client.query(
      "SELECT * FROM registrations WHERE user_id = $1 AND event_id = $2",
      [user_id, event_id]
    );
    if (duplicateCheck.rows.length > 0) {
      return res.status(400).json({ error: "User already registered for this event" });
    }


    const countResult = await client.query(
      "SELECT COUNT(*) FROM registrations WHERE event_id = $1",
      [event_id]
    );
    const currentCount = parseInt(countResult.rows[0].count);

    if (currentCount >= event.capacity) {
      return res.status(400).json({ error: "Event is full" });
    }


    const registerQuery = `
      INSERT INTO registrations (user_id, event_id)
      VALUES ($1, $2)
      RETURNING *;
    `;
    const registerResult = await client.query(registerQuery, [user_id, event_id]);

    res.status(201).json({
      message: "User registered successfully",
      registration: registerResult.rows[0],
    });

  } catch (error) {
    console.error("Error registering for event:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};



const createUser = async (req, res) => {
  try {
    const { username, email } = req.body;

    if (!username || !email) {
      return res.status(400).json({ error: 'Username and email are required' });
    }

    const query = `
      INSERT INTO users (username, email)
      VALUES ($1, $2)
      RETURNING user_id, username, email, created_at
    `;
    const values = [username, email];

    const result = await client.query(query, values);

    res.status(201).json({
      message: 'User created successfully',
      user: result.rows[0]
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};





const registerUserForEvent = async (req, res) => {
  try {
    const { user_id, event_id } = req.body;

    if (!user_id || !event_id) {
      return res.status(400).json({ error: 'user_id and event_id are required' });
    }

    // Check if user exists
    const userCheck = await client.query('SELECT * FROM users WHERE user_id = $1', [user_id]);
    if (!userCheck.rows.length) return res.status(404).json({ error: 'User not found' });

    // Check if event exists
    const eventCheck = await client.query('SELECT * FROM events WHERE event_id = $1', [event_id]);
    if (!eventCheck.rows.length) return res.status(404).json({ error: 'Event not found' });

    const event = eventCheck.rows[0];
    const now = new Date();

    // Disallow past events
    if (new Date(event.event_datetime) < now) {
      return res.status(400).json({ error: 'Cannot register for past events' });
    }

    // Prevent duplicate registration
    const duplicateCheck = await client.query(
      'SELECT * FROM registrations WHERE user_id = $1 AND event_id = $2',
      [user_id, event_id]
    );
    if (duplicateCheck.rows.length) {
      return res.status(409).json({ error: 'User already registered for this event' });
    }

    // Check capacity
    const countResult = await client.query(
      'SELECT COUNT(*) FROM registrations WHERE event_id = $1',
      [event_id]
    );
    const registeredCount = parseInt(countResult.rows[0].count);
    if (registeredCount >= event.capacity) {
      return res.status(400).json({ error: 'Event is full' });
    }

    // Register user
    const insertQuery = `
      INSERT INTO registrations (user_id, event_id)
      VALUES ($1, $2)
      RETURNING id, user_id, event_id, registered_at
    `;
    const insertResult = await client.query(insertQuery, [user_id, event_id]);

    res.status(201).json({
      message: 'User registered successfully',
      registration: insertResult.rows[0]
    });

  } catch (error) {
    console.error('Error registering user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};


const cancelRegistration = async (req, res) => {
  try {
    const { user_id, event_id } = req.body;

    if (!user_id || !event_id) {
      return res.status(400).json({ error: 'user_id and event_id are required' });
    }

    const check = await client.query(
      'SELECT * FROM registrations WHERE user_id = $1 AND event_id = $2',
      [user_id, event_id]
    );

    if (!check.rows.length) {
      return res.status(400).json({ error: 'User is not registered for this event' });
    }

    const deleteResult = await client.query(
      'DELETE FROM registrations WHERE user_id = $1 AND event_id = $2 RETURNING *',
      [user_id, event_id]
    );

    res.status(200).json({
      message: 'Registration cancelled successfully',
      cancelled_registration: deleteResult.rows[0]
    });

  } catch (error) {
    console.error('Error cancelling registration:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};



const listUpcomingEvents = async (req, res) => {
  try {
    const query = `
      SELECT 
        e.event_id,
        e.title,
        e.event_datetime,
        e.location,
        e.capacity,
        e.created_at,
        COALESCE(
          json_agg(
            json_build_object(
              'user_id', r.user_id,
              'registered_at', r.registered_at
            )
          ) FILTER (WHERE r.id IS NOT NULL), '[]'
        ) AS registered_users
      FROM events e
      LEFT JOIN registrations r ON e.event_id = r.event_id
      WHERE e.event_datetime > NOW()
      GROUP BY e.event_id
      ORDER BY e.event_datetime ASC, e.location ASC;
    `;

    const result = await client.query(query);
    res.status(200).json(result.rows);

  } catch (error) {
    console.error('Error fetching upcoming events:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { listUpcomingEvents };
const getEventStats = async (req, res) => {
  try {
    const { event_id } = req.params;

    if (!event_id) return res.status(400).json({ error: 'event_id is required' });

    const eventResult = await client.query('SELECT * FROM events WHERE event_id = $1', [event_id]);
    if (!eventResult.rows.length) return res.status(404).json({ error: 'Event not found' });

    const event = eventResult.rows[0];

    const countResult = await client.query(
      'SELECT COUNT(*) FROM registrations WHERE event_id = $1',
      [event_id]
    );

    const totalRegistrations = parseInt(countResult.rows[0].count);
    const remainingCapacity = event.capacity - totalRegistrations;
    const percentageUsed = ((totalRegistrations / event.capacity) * 100).toFixed(2);

    res.status(200).json({
      event_id: event.event_id,
      title: event.title,
      total_registrations: totalRegistrations,
      remaining_capacity: remainingCapacity,
      percentage_capacity_used: percentageUsed + '%'
    });

  } catch (error) {
    console.error('Error fetching event stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getEventStats, createEvent, createUser, registerForEvent, cancelRegistration, registerUserForEvent, listUpcomingEvents };
