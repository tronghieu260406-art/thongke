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
    const { user_id, month, category } = event.queryStringParameters || {};

    if (!user_id) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing user_id' }),
      };
    }

    let query = supabase
      .from('expenses')
      .select('*')
      .eq('user_id', user_id)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (month) {
      // month is YYYY-MM
      const start = `${month}-01`;
      const [y, m] = month.split('-');
      const end = new Date(y, m, 0).toISOString().split('T')[0];
      query = query.gte('date', start).lte('date', end);
    }

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error) throw error;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ data }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
