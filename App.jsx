import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Lock, Search, Trash2, UserPlus, Users } from 'lucide-react'

const STORAGE_KEY = 'kst-mandir-attendance-v1'

function formatDateTimeUK(d) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(d)
}
function getYearMonth(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}
function monthLabel(yyyymm) {
  const [y, m] = yyyymm.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}
function downloadCSV(filename, rows) {
  const process = (v) => {
    if (v == null) return ''
    const s = String(v).replaceAll('"', '""')
    if (s.search(/[",\n]/g) >= 0) return '"' + s + '"'
    return s
  }
  const csv = rows.map((r) => r.map(process).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
}

const GROUP_OPTIONS = ['Kishore','Kishori','Yuvak','Yuvati','Bal','Balika','Seva Team','Visitor']
const MANDIR_OPTIONS = ['London Neasden','Leicester','Coventry','Manchester','Birmingham','Chigwell','Other']

function useAttendance() {
  const [records, setRecords] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch (e) {
      console.error('Failed to parse storage', e)
      return []
    }
  })
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  }, [records])

  const addRecord = (rec) => setRecords((prev) => [rec, ...prev])
  const deleteRecord = (id) => setRecords((prev) => prev.filter((r) => r.id !== id))
  const clearMonth = (month) => setRecords((prev) => prev.filter((r) => r.month !== month))
  return { records, addRecord, deleteRecord, clearMonth }
}

export default function App() {
  const { records, addRecord, deleteRecord, clearMonth } = useAttendance()
  const [activeTab, setActiveTab] = useState('sign')
  const [adminMode, setAdminMode] = useState(false)
  const [adminPinInput, setAdminPinInput] = useState('')
  const [filterMonth, setFilterMonth] = useState(getYearMonth())
  const [search, setSearch] = useState('')

  const monthList = useMemo(() => {
    const set = new Set(records.map((r) => r.month))
    const now = new Date()
    for (let i = -11; i <= 11; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
      set.add(getYearMonth(d))
    }
    return Array.from(set).sort()
  }, [records])

  const monthRecords = useMemo(() => {
    const s = search.trim().toLowerCase()
    return records.filter((r) =>
      r.month === filterMonth &&
      (!s || [r.name, r.email, r.phone, r.group, r.mandir, r.sid].some((f) => (f || '').toLowerCase().includes(s)))
    )
  }, [records, filterMonth, search])

  const totalThisMonth = useMemo(() => records.filter((r) => r.month === getYearMonth()).length, [records])

  function handleSubmit(e) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const name = String(fd.get('name')).trim()
    const sid = String(fd.get('sid')).trim()
    const email = String(fd.get('email')).trim()
    const phone = String(fd.get('phone')).trim()
    const group = String(fd.get('group'))
    const mandir = String(fd.get('mandir'))
    const month = String(fd.get('month'))

    if (!name) { alert('Please enter your full name.'); return; }
    if (!sid || isNaN(Number(sid))) { alert('Please enter a valid numerical SID.'); return; }

    const rec = {
      id: crypto.randomUUID(),
      name, sid, email: email || '', phone: phone || '',
      group: group || '', mandir: mandir || '',
      month: month || getYearMonth(),
      createdAtISO: new Date().toISOString(),
    }
    addRecord(rec)
    e.currentTarget.reset()
    e.currentTarget.querySelector('[name="month"]').value = rec.month
  }

  function exportMonth() {
    const rows = [[ 'SID','Name','Email','Phone','Group','Mandir','Month','Signed At' ],
      ...monthRecords.map((r) => [r.sid, r.name, r.email, r.phone, r.group, r.mandir, r.month, formatDateTimeUK(new Date(r.createdAtISO))])]
    downloadCSV(`KST-Attendance-${filterMonth}.csv`, rows)
  }

  function toggleAdmin() {
    if (adminMode) { setAdminMode(false); setAdminPinInput(''); return; }
    if (adminPinInput === '108') { setAdminMode(true); setAdminPinInput(''); }
    else { alert('Incorrect PIN. Hint: 108') }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/Gradient_KSTlogo.png" alt="KST Logo" className="w-16 h-auto" />
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold leading-tight">KST Monthly Mandir Sign‑In</h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Quick, simple registration for each visit. {totalThisMonth} sign‑ins this month.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input className="input w-28" placeholder="Admin PIN" type="password" value={adminPinInput} onChange={(e)=>setAdminPinInput(e.target.value)} />
            <button className={`btn ${adminMode ? '' : 'btn-primary'}`} onClick={toggleAdmin}>
              <Lock size={16} /> {adminMode ? 'Admin on' : 'Admin'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4">
        <div className="w-full sm:w-auto inline-grid grid-cols-2 gap-2 border rounded-xl p-1 bg-white shadow-sm">
          <button className={`tab ${activeTab==='sign' ? 'tab-active' : ''}`} onClick={()=>setActiveTab('sign')}><span className="inline-flex items-center gap-2"><UserPlus size={16}/> Sign In</span></button>
          <button className={`tab ${activeTab==='attendance' ? 'tab-active' : ''}`} onClick={()=>setActiveTab('attendance')}><span className="inline-flex items-center gap-2"><Users size={16}/> Attendance</span></button>
        </div>

        {activeTab === 'sign' && (
          <motion.div initial={{opacity:0, y:8}} animate={{opacity:1,y:0}} className="mt-4">
            <div className="card">
              <div className="card-header">
                <div className="card-title">Register your visit</div>
                <p className="text-sm text-gray-500">Please enter your details below. Fields marked * are required.</p>
              </div>
              <div className="card-content">
                <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="col-span-1 sm:col-span-2">
                    <label htmlFor="name" className="label">Full name *</label>
                    <input id="name" name="name" placeholder="e.g., Rohan Patel" className="input" required />
                  </div>

                  <div>
                    <label htmlFor="sid" className="label">SID *</label>
                    <input id="sid" name="sid" placeholder="Enter numerical SID" className="input" inputMode="numeric" pattern="[0-9]*" required />
                  </div>

                  <div>
                    <label htmlFor="email" className="label">Email</label>
                    <input id="email" name="email" type="email" placeholder="name@example.com" className="input" />
                  </div>

                  <div>
                    <label htmlFor="phone" className="label">Phone</label>
                    <input id="phone" name="phone" inputMode="tel" placeholder="07xxxxxxxxx" className="input" />
                  </div>

                  <div>
                    <label className="label">Group</label>
                    <select name="group" className="select" defaultValue="">
                      <option value="">Select or leave blank</option>
                      {GROUP_OPTIONS.map((g) => (<option key={g} value={g}>{g}</option>))}
                    </select>
                  </div>

                  <div>
                    <label className="label">Mandir</label>
                    <select name="mandir" className="select" defaultValue="">
                      <option value="">Select or leave blank</option>
                      {MANDIR_OPTIONS.map((m) => (<option key={m} value={m}>{m}</option>))}
                    </select>
                  </div>

                  <div>
                    <label className="label">Month</label>
                    <select name="month" className="select" defaultValue={getYearMonth()}>
                      {monthList.map((m) => (<option key={m} value={m}>{monthLabel(m)}</option>))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 flex items-center gap-3 pt-2">
                    <button type="submit" className="btn btn-primary"><UserPlus size={16}/> Sign me in</button>
                    <span className="badge">Data saved on this device</span>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'attendance' && (
          <motion.div initial={{opacity:0, y:8}} animate={{opacity:1,y:0}} className="mt-4">
            <div className="card">
              <div className="card-header flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="card-title">Attendance</div>
                  <div className="flex items-center gap-2">
                    <select className="select w-44" value={filterMonth} onChange={(e)=>setFilterMonth(e.target.value)}>
                      {monthList.map((m) => (<option key={m} value={m}>{monthLabel(m)}</option>))}
                    </select>
                    <button className="btn" onClick={exportMonth}><Download size={16}/> Export CSV</button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Search size={16} className="text-gray-500"/>
                  <input className="input" placeholder="Search by SID, name, email, phone, group..." value={search} onChange={(e)=>setSearch(e.target.value)} />
                </div>
              </div>
              <div className="card-content">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left border-b">
                        <th className="py-2 pr-2">SID</th>
                        <th className="py-2 pr-2">Name</th>
                        <th className="py-2 pr-2">Group</th>
                        <th className="py-2 pr-2">Mandir</th>
                        <th className="py-2 pr-2">Email</th>
                        <th className="py-2 pr-2">Phone</th>
                        <th className="py-2 pr-2">Signed at</th>
                        {adminMode && <th className="py-2 pr-2">Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {monthRecords.length === 0 ? (
                        <tr>
                          <td colSpan={adminMode?8:7} className="text-center text-gray-500 py-8">No records for {monthLabel(filterMonth)} yet.</td>
                        </tr>
                      ) : (
                        monthRecords.map((r) => (
                          <tr key={r.id} className="border-b hover:bg-gray-50">
                            <td className="py-2 pr-2 font-medium">{r.sid}</td>
                            <td className="py-2 pr-2">{r.name}</td>
                            <td className="py-2 pr-2">{r.group}</td>
                            <td className="py-2 pr-2">{r.mandir}</td>
                            <td className="py-2 pr-2">{r.email}</td>
                            <td className="py-2 pr-2">{r.phone}</td>
                            <td className="py-2 pr-2 whitespace-nowrap">{formatDateTimeUK(new Date(r.createdAtISO))}</td>
                            {adminMode && (
                              <td className="py-2 pr-2">
                                <button className="btn btn-ghost" onClick={()=>deleteRecord(r.id)}>
                                  <Trash2 size={16}/>
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {adminMode && (
                  <div className="flex items-center justify-between mt-4">
                    <div className="text-xs text-gray-500">Admin tools enabled</div>
                    <button className="btn btn-danger" onClick={()=>{
                      if (confirm(`Clear ALL records for ${monthLabel(filterMonth)}? This cannot be undone.`)) {
                        clearMonth(filterMonth)
                      }
                    }}><Trash2 size={16}/> Clear this month</button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        <footer className="text-center text-xs text-gray-500 mt-8">
          <p>Data is stored locally in your browser. To sync across devices, connect to a backend (e.g., Google Sheets). © {new Date().getFullYear()} KST</p>
        </footer>
      </main>
    </div>
  )
}
