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

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      // タスク一覧取得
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
      
      return res.status(200).json(tasks);
    }
    
    if (req.method === 'POST') {
      // タスク追加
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
      
      return res.status(200).json({
        id: data.id,
        name,
        category,
        daysLeft,
        x,
        y,
      });
    }
    
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
}
