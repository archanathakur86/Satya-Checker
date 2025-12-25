import { Outlet, NavLink } from 'react-router-dom'

export default function MainLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-gray-900">
      <nav className="sticky top-0 z-40 border-b bg-white/80 backdrop-blur shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
          <NavLink to="/" className="font-bold text-xl tracking-tight flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-blue-600 text-white text-sm">✓</span>
            Satya<span className="text-blue-600">Checker</span>
          </NavLink>
          <div className="flex-1" />
          <NavLink to="/" className={({isActive})=>`px-3 py-2 rounded-md text-sm font-medium ${isActive? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:text-blue-600 hover:bg-slate-50'}`}>Home</NavLink>
          <NavLink to="/check" className={({isActive})=>`px-3 py-2 rounded-md text-sm font-medium ${isActive? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:text-blue-600 hover:bg-slate-50'}`}>Text Check</NavLink>
          <NavLink to="/image-check" className={({isActive})=>`px-3 py-2 rounded-md text-sm font-medium ${isActive? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:text-blue-600 hover:bg-slate-50'}`}>Image Check</NavLink>
          {typeof window !== 'undefined' && localStorage.getItem('token') && (
            <NavLink to="/profile" className={({isActive})=>`px-3 py-2 rounded-md text-sm font-medium ${isActive? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:text-blue-600 hover:bg-slate-50'}`}>Profile</NavLink>
          )}
          {typeof window !== 'undefined' && localStorage.getItem('token') ? (
            <button
              onClick={() => { localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href = '/' }}
              className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-blue-600 hover:bg-slate-50"
            >Logout</button>
          ) : (
            <>
              <NavLink to="/login" className={({isActive})=>`px-3 py-2 rounded-md text-sm font-medium ${isActive? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:text-blue-600 hover:bg-slate-50'}`}>Login</NavLink>
              <NavLink to="/register" className={({isActive})=>`px-3 py-2 rounded-md text-sm font-medium ${isActive? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:text-blue-600 hover:bg-slate-50'}`}>Register</NavLink>
            </>
          )}
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t bg-white/80">
        <div className="max-w-6xl mx-auto px-4 py-6 text-sm text-gray-600">
          © {new Date().getFullYear()} SatyaChecker. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
