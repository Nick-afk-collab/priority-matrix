import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const NOTION_KEY = process.env.NOTION_API_KEY;
const DATABASE_ID = process.env.NOTION_DATABASE_ID;
const NOTION_VERSION = '2022-06-28';

const notionFetch = async (endpoint, options = {}) => {
  const res = await fetch(`https://api.notion.com/v1${endpoint}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${NOTION_KEY}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  return res.json();
};

// タスク一覧取得
app.get('/api/tasks', async (req, res) => {
  try {
    const data = await notionFetch(`/databases/${DATABASE_ID}/query`, {
      method: 'POST',
      body: JSON.stringify({ sorts: [{ property: 'DaysLeft', direction: 'ascending' }] }),
    });
    
    const tasks = data.results.map(page => ({
      id: page.id,
      name: page.properties.Name?.title?.[0]?.text?.content || '',
      category: page.properties.Category?.select?.name || 'その他',
      daysLeft: page.properties.DaysLeft?.number || 1,
      x: page.properties.X?.number || 50,
      y: page.properties.Y?.number || 50,
    }));
    
    res.json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// タスク追加
app.post('/api/tasks', async (req, res) => {
  try {
    const { name, category, daysLeft, x, y } = req.body;
    const data = await notionFetch('/pages', {
      method: 'POST',
      body: JSON.stringify({
        parent: { database_id: DATABASE_ID },
        properties: {
          Name: { title: [{ text: { content: name } }] },
          Category: { select: { name: category } },
          DaysLeft: { number: daysLeft },
          X: { number: x },
          Y: { number: y },
        },
      }),
    });
    
    res.json({
      id: data.id,
      name,
      category,
      daysLeft,
      x,
      y,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// タスク更新
app.patch('/api/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, daysLeft, x, y } = req.body;
    
    const properties = {};
    if (name !== undefined) properties.Name = { title: [{ text: { content: name } }] };
    if (category !== undefined) properties.Category = { select: { name: category } };
    if (daysLeft !== undefined) properties.DaysLeft = { number: daysLeft };
    if (x !== undefined) properties.X = { number: x };
    if (y !== undefined) properties.Y = { number: y };
    
    await notionFetch(`/pages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ properties }),
    });
    
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// タスク削除（アーカイブ）
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await notionFetch(`/pages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ archived: true }),
    });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`🚀 API Server running on http://localhost:${PORT}`);
});
