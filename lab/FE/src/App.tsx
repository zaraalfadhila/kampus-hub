
import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  })

  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [user, setUser] = useState<string | null>(null)

  useEffect(() => {
    fetch('http://localhost:3000/me', {
      credentials: 'include'
    })
      .then(res => res.json())
      .then(data => {
        if (data.loggedIn) {
          setUser(data.username)
        }
      })
      .catch(error => console.log(error))
  }, [])

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)
    setStatus(null)

    try {
      const response = await fetch('http://localhost:3000/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData),
        credentials: 'include'
      })

      const data = await response.json()

      if (response.ok) {
        setUser(data.username)
        setStatus(data.message || 'Login Berhasil!')
        setFormData({
          username: '',
          password: ''
        })
      } else {
        setStatus(data.message || 'Login Gagal!')
      }
    } catch (error) {
      console.error('Error:', error)
      setStatus('Terjadi kesalahan koneksi ke server.')
    } finally {
      setIsLoading(false)
    }
  }

  const onLogout = async () => {
    try {
      const response = await fetch('http://localhost:3000/logout', {
        method: 'POST',
        credentials: 'include'
      })

      const data = await response.json()

      if (response.ok) {
        setUser(null)
        setStatus(data.message)
      }
    } catch (error) {
      console.error('Error:', error)
      setStatus('Logout gagal!')
    }
  }

  return (
    <div style={{ padding: '40px', fontFamily: 'Arial' }}>
      <h2>Kampus Hub Universitas Wahidiyah</h2>

      {user ? (
        <div>
          <h3>Selamat datang, {user}!</h3>
          <p>Login berhasil. Session aktif.</p>

          <button onClick={onLogout} style={{ padding: '8px 16px' }}>
            Logout
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit}>
          <div style={{ marginBottom: '10px' }}>
            <label htmlFor="username">Username: </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={onChange}
              style={{ padding: '6px', marginLeft: '10px' }}
              required
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label htmlFor="password">Password: </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={onChange}
              style={{ padding: '6px', marginLeft: '10px' }}
              required
            />
          </div>

          <br />

          <button
            type="submit"
            disabled={isLoading}
            style={{ padding: '8px 16px' }}
          >
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      )}

      {status && (
        <p style={{ marginTop: '15px', color: 'blue' }}>
          <b>{status}</b>
        </p>
      )}
    </div>
  )
}

export default App
