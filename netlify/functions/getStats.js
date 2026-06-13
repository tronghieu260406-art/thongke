import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

export const handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers };
  }

  try {
    const { user_id, year = new Date().getFullYear().toString() } = event.queryStringParameters || {};

    if (!user_id) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing user_id' }),
      };
    }

    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const startOfMonth = `${currentMonthStr}-01`;
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
    
    const startOfYear = `${year}-01-01`;
    const endOfYear = `${year}-12-31`;

    const [monthDataRes, categoryDataRes, yearDataRes] = await Promise.all([
      supabase
        .from('expenses')
        .select('amount, date')
        .eq('user_id', user_id)
        .gte('date', startOfMonth)
        .lte('date', endOfMonth),
      
      supabase
        .from('expenses')
        .select('amount, category')
        .eq('user_id', user_id)
        .gte('date', startOfYear)
        .lte('date', endOfYear),
        
      supabase
        .from('expenses')
        .select('amount, date')
        .eq('user_id', user_id)
        .gte('date', startOfYear)
        .lte('date', endOfYear)
    ]);

    if (monthDataRes.error) throw monthDataRes.error;
    if (categoryDataRes.error) throw categoryDataRes.error;
    if (yearDataRes.error) throw yearDataRes.error;

    const monthTotal = monthDataRes.data.reduce((sum, item) => sum + Number(item.amount), 0);
    const today = now.getDate();
    const dailyAvg = today > 0 ? Math.round(monthTotal / today) : 0;

    const byCategory = {};
    categoryDataRes.data.forEach(item => {
      byCategory[item.category] = (byCategory[item.category] || 0) + Number(item.amount);
    });

    let topCategory = { name: '-', amount: 0 };
    for (const [name, amount] of Object.entries(byCategory)) {
      if (amount > topCategory.amount) {
        topCategory = { name, amount };
      }
    }

    const byMonth = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0, "7": 0, "8": 0, "9": 0, "10": 0, "11": 0, "12": 0 };
    yearDataRes.data.forEach(item => {
      const m = parseInt(item.date.split('-')[1], 10);
      byMonth[m.toString()] += Number(item.amount);
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        monthTotal,
        dailyAvg,
        topCategory,
        byCategory,
        byMonth
      }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
