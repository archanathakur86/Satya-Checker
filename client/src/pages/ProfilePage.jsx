export default function ProfilePage() {
  let user = null
  if (typeof window !== 'undefined') {
    try { user = JSON.parse(localStorage.getItem('user') || 'null') } catch {}
  }
  return (
    <div className="max-w-2xl mx-auto grid gap-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Your Profile</h1>
        <p className="text-gray-600">Manage your account details.</p>
      </div>
      <div className="bg-white border rounded-xl shadow p-5 grid gap-3">
        {user ? (
          <>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div className="text-gray-500">Name</div>
              <div className="col-span-2 font-medium">{user.name}</div>
              <div className="text-gray-500">Email</div>
              <div className="col-span-2 font-medium">{user.email}</div>
            </div>
            <div className="pt-2 text-sm text-gray-600">More features coming soon.</div>
          </>
        ) : (
          <div className="text-gray-600">You’re not logged in.</div>
        )}
      </div>
    </div>
  )
}
