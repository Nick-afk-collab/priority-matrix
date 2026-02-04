const NOTION_KEY = process.env.NOTION_API_KEY;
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
  res.setHeader('Access-Control-Allow-Methods', 'PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { id } = req.query;

  try {
    if (req.method === 'PATCH') {
      // タスク更新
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
      
      return res.status(200).json({ success: true });
    }
    
    if (req.method === 'DELETE') {
      // タスク削除（アーカイブ）
      await notionFetch(`/pages/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ archived: true }),
      });
      return res.status(200).json({ success: true });
    }
    
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
}
