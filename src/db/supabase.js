// Server-side only database connection
let pool = null

// Initialize connection pool only on server-side
const getPool = async () => {
  if (typeof window !== 'undefined') {
    throw new Error('Database operations can only be performed on the server side')
  }
  
  if (!pool) {
    const { Pool } = await import('pg')
    pool = new Pool({
      connectionString: process.env.POSTGRESQL_URL,
      ssl: {
        rejectUnauthorized: false
      }
    })
  }
  
  return pool
}

// Database query helper (server-side only)
export const query = async (text, params) => {
  if (typeof window !== 'undefined') {
    throw new Error('Database queries can only be performed on the server side')
  }
  
  const poolInstance = await getPool()
  const client = await poolInstance.connect()
  
  try {
    const result = await client.query(text, params)
    return result
  } catch (error) {
    console.error('Database query error:', error)
    throw error
  } finally {
    client.release()
  }
}

// Legacy supabase-like interface for easier migration (server-side only)
export const supabase = {
  from: (table) => ({
    insert: async (data) => {
      if (typeof window !== 'undefined') {
        throw new Error('Database operations can only be performed on the server side')
      }
      
      try {
        const columns = Object.keys(data).join(', ')
        const placeholders = Object.keys(data).map((_, i) => `$${i + 1}`).join(', ')
        const values = Object.values(data)
        
        const text = `INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING *`
        const result = await query(text, values)
        
        return { data: result.rows, error: null }
      } catch (error) {
        return { data: null, error }
      }
    },
    
    select: (columns = '*') => {
      let whereClause = ''
      let whereParams = []
      let orderClause = ''
      
      const buildQuery = async () => {
        if (typeof window !== 'undefined') {
          throw new Error('Database operations can only be performed on the server side')
        }
        
        try {
          const text = `SELECT ${columns} FROM ${table} ${whereClause} ${orderClause}`.trim()
          const result = await query(text, whereParams)
          return { data: result.rows, error: null }
        } catch (error) {
          return { data: null, error }
        }
      }
      
      return {
        eq: (column, value) => {
          whereClause = `WHERE ${column} = $1`
          whereParams = [value]
          
          return {
            single: async () => {
              if (typeof window !== 'undefined') {
                throw new Error('Database operations can only be performed on the server side')
              }
              
              try {
                const text = `SELECT ${columns} FROM ${table} ${whereClause} LIMIT 1`
                const result = await query(text, whereParams)
                
                return { data: result.rows[0] || null, error: null }
              } catch (error) {
                return { data: null, error }
              }
            },
            
            order: (orderColumn, options = {}) => {
              const direction = options.ascending === false ? 'DESC' : 'ASC'
              orderClause = `ORDER BY ${orderColumn} ${direction}`
              
              // Return a promise-like object that can be awaited directly
              return {
                then: (resolve, reject) => {
                  buildQuery().then(resolve).catch(reject)
                }
              }
            }
          }
        },
        
        order: (orderColumn, options = {}) => {
          const direction = options.ascending === false ? 'DESC' : 'ASC'
          orderClause = `ORDER BY ${orderColumn} ${direction}`
          
          // Return a promise-like object that can be awaited directly
          return {
            then: (resolve, reject) => {
              buildQuery().then(resolve).catch(reject)
            }
          }
        }
      }
    },
    
    upsert: async (data, options = {}) => {
      if (typeof window !== 'undefined') {
        throw new Error('Database operations can only be performed on the server side')
      }
      
      try {
        const columns = Object.keys(data).join(', ')
        const placeholders = Object.keys(data).map((_, i) => `$${i + 1}`).join(', ')
        const values = Object.values(data)
        const conflictColumn = options.onConflict
        
        const updateColumns = Object.keys(data)
          .filter(key => key !== conflictColumn)
          .map(key => `${key} = EXCLUDED.${key}`)
          .join(', ')
        
        const text = `
          INSERT INTO ${table} (${columns}) 
          VALUES (${placeholders}) 
          ON CONFLICT (${conflictColumn}) 
          DO UPDATE SET ${updateColumns}
          RETURNING *
        `
        
        const result = await query(text, values)
        return { data: result.rows, error: null }
      } catch (error) {
        return { data: null, error }
      }
    }
  })
}