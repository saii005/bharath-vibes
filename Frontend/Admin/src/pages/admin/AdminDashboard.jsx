import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, BookOpen, GraduationCap, IndianRupee, Search,
  CheckCircle2, XCircle, Shield, RefreshCw, Sparkles, Receipt
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import AvatarBadge from '../../components/AvatarBadge';
import AshokaChakra from '../../components/AshokaChakra';

export default function AdminDashboard() {
  const { user: currentAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('users');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState({ type: '', text: '' });

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 3500);
  };

  const fetchDashboardData = useCallback(async (roleParam = roleFilter, queryParam = searchTerm) => {
    try {
      const [ovRes, usersRes, coursesRes] = await Promise.all([
        axiosClient.get('/admin/overview'),
        axiosClient.get('/admin/users', {
          params: {
            ...(roleParam !== 'all' ? { role: roleParam } : {}),
            ...(queryParam.trim() ? { search: queryParam.trim() } : {})
          }
        }),
        axiosClient.get('/admin/courses')
      ]);
      setOverview(ovRes.data);
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      setCourses(Array.isArray(coursesRes.data) ? coursesRes.data : []);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to load admin console data.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, searchTerm]);

  useEffect(() => {
    let active = true;
    Promise.all([
      axiosClient.get('/admin/overview'),
      axiosClient.get('/admin/users'),
      axiosClient.get('/admin/courses')
    ])
      .then(([ovRes, usersRes, coursesRes]) => {
        if (!active) return;
        setOverview(ovRes.data);
        setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
        setCourses(Array.isArray(coursesRes.data) ? coursesRes.data : []);
      })
      .catch((err) => {
        if (active) {
          showToast('error', err.response?.data?.message || 'Failed to load admin console data.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const handleFilterChange = (nextRole) => {
    setRoleFilter(nextRole);
    fetchDashboardData(nextRole, searchTerm);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDashboardData(roleFilter, searchTerm);
  };

  const handleUserStatusToggle = async (targetUser) => {
    setBusyId(targetUser._id);
    try {
      const nextActive = !targetUser.isActive;
      const { data } = await axiosClient.patch(`/admin/users/${targetUser._id}/status`, {
        isActive: nextActive
      });
      setUsers((prev) => prev.map((u) => (u._id === targetUser._id ? { ...u, isActive: data.isActive } : u)));
      setOverview((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          activeUsers: nextActive ? prev.activeUsers + 1 : Math.max(0, prev.activeUsers - 1)
        };
      });
      showToast('success', `${targetUser.name} is now ${nextActive ? 'Active' : 'Deactivated'}.`);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Unable to update user status.');
    } finally {
      setBusyId('');
    }
  };

  const handleUserRoleChange = async (targetUser, newRole) => {
    setBusyId(targetUser._id);
    try {
      const { data } = await axiosClient.patch(`/admin/users/${targetUser._id}/status`, {
        role: newRole
      });
      setUsers((prev) => prev.map((u) => (u._id === targetUser._id ? { ...u, role: data.role } : u)));
      showToast('success', `${targetUser.name} role updated to ${newRole}.`);
      fetchDashboardData(roleFilter, searchTerm);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Unable to change user role.');
    } finally {
      setBusyId('');
    }
  };

  const handleToggleCoursePublish = async (course) => {
    setBusyId(course._id);
    try {
      const nextState = !course.isPublished;
      const { data } = await axiosClient.patch(`/admin/courses/${course._id}/publish`, {
        isPublished: nextState
      });
      setCourses((prev) => prev.map((c) => (c._id === course._id ? data : c)));
      showToast('success', `Course "${course.title}" is now ${nextState ? 'Published' : 'Unpublished'}.`);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Unable to update course publish state.');
    } finally {
      setBusyId('');
    }
  };

  const formatCurrency = (cents) => {
    const dollars = ((cents || 0) / 100).toFixed(2);
    return `$${dollars}`;
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="tiranga-hero-bg text-[#FBF4E8] rounded-[28px] p-6 sm:p-8 border border-[#1B2440]/20 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-[#E8946F]/45 text-xs font-extrabold text-[#F6B89A] mb-3">
              <Sparkles size={13} className="text-[#F6B89A]" />
              Bharath Vibes Governance Center
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-black text-white tracking-tight">
              Platform Administration &amp; Moderation
            </h2>
            <p className="text-sm text-[#FBF4E8]/80 font-medium mt-1 max-w-2xl">
              Manage platform accounts, roles, two-factor posture, course publishing status, and subscription revenue across Bharath Vibes.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start md:self-center">
            <button
              onClick={() => fetchDashboardData(roleFilter, searchTerm)}
              className="px-4 py-2.5 rounded-full bg-[#FFFAF1] hover:bg-white text-[#1B2440] font-bold text-sm border border-white/20 shadow-sm flex items-center gap-2 transition-all cursor-pointer"
            >
              <RefreshCw size={15} />
              Refresh Data
            </button>
          </div>
        </div>
        <div className="hidden lg:block absolute right-8 -bottom-6 opacity-15 pointer-events-none">
          <AshokaChakra size={140} color="#FBF4E8" />
        </div>
      </section>

      {toast.text && (
        <div
          className={`px-4 py-3 rounded-2xl border text-sm font-bold flex items-center gap-2 shadow-sm ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-300 text-red-700'
              : 'bg-[#2F6F48]/10 border-[#2F6F48]/35 text-[#2F6F48]'
          }`}
        >
          {toast.type === 'error' ? <XCircle size={17} /> : <CheckCircle2 size={17} />}
          {toast.text}
        </div>
      )}

      {/* KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="tiranga-card rounded-2xl p-5 border border-[#D96B38]/35">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#D96B38]">
              Total Users
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#D96B38]/15 text-[#D96B38] flex items-center justify-center">
              <Users size={18} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#1B2440]">
            {loading ? '...' : overview?.totalUsers ?? 0}
          </p>
          <p className="text-xs font-semibold text-[#1B2440]/65 mt-1">
            {overview?.activeUsers ?? 0} active accounts
          </p>
        </div>

        <div className="tiranga-card rounded-2xl p-5 border border-[#1B2440]/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#1B2440]">
              Courses &amp; Cohorts
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#1B2440]/10 text-[#1B2440] flex items-center justify-center">
              <BookOpen size={18} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#1B2440]">
            {loading ? '...' : overview?.totalCourses ?? 0}
          </p>
          <p className="text-xs font-semibold text-[#1B2440]/65 mt-1">
            {overview?.totalCohorts ?? 0} live cohorts scheduled
          </p>
        </div>

        <div className="tiranga-card rounded-2xl p-5 border border-[#2F6F48]/35">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#2F6F48]">
              Submissions
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#2F6F48]/15 text-[#2F6F48] flex items-center justify-center">
              <GraduationCap size={18} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#1B2440]">
            {loading ? '...' : overview?.totalSubmissions ?? 0}
          </p>
          <p className="text-xs font-semibold text-[#1B2440]/65 mt-1">
            Kids: {overview?.roleCounts?.kid ?? 0} · Teachers: {overview?.roleCounts?.teacher ?? 0}
          </p>
        </div>

        <div className="tiranga-card rounded-2xl p-5 border border-[#D96B38]/35">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#D96B38]">
              Total Revenue
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#D96B38]/15 text-[#D96B38] flex items-center justify-center">
              <IndianRupee size={18} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#2F6F48]">
            {loading ? '...' : formatCurrency(overview?.totalRevenueCents)}
          </p>
          <p className="text-xs font-semibold text-[#1B2440]/65 mt-1">
            {overview?.recentInvoices?.length ?? 0} recent paid invoices
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1B2440]/12 pb-3">
        {[
          { id: 'users', label: `Users (${users.length})` },
          { id: 'courses', label: `Course Moderation (${courses.length})` },
          { id: 'billing', label: `Recent Invoices (${overview?.recentInvoices?.length ?? 0})` }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#1B2440] text-white shadow-sm'
                : 'bg-white border border-[#1B2440]/15 text-[#1B2440]/75 hover:border-[#D96B38]/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* USERS TAB */}
      {activeTab === 'users' && (
        <section className="tiranga-card rounded-3xl p-6 border border-[#1B2440]/15 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {['all', 'kid', 'parent', 'teacher', 'admin'].map((r) => (
                <button
                  key={r}
                  onClick={() => handleFilterChange(r)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                    roleFilter === r
                      ? 'bg-[#D96B38] text-white shadow-sm'
                      : 'bg-[#1B2440]/5 text-[#1B2440] hover:bg-[#1B2440]/12'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1B2440]/45" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name or email..."
                  className="pl-9 pr-3 py-2 rounded-xl border border-[#1B2440]/20 bg-white text-sm text-[#1B2440] focus:outline-none focus:border-[#D96B38]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1B2440] text-white text-xs font-bold hover:bg-[#1B2440]/90 cursor-pointer"
              >
                Search
              </button>
            </form>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1B2440]/15 text-[11px] font-black uppercase tracking-wider text-[#1B2440]/65">
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">2FA</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2440]/10 text-sm">
                {users.map((u) => {
                  const isSelf = String(u._id) === String(currentAdmin?.id || currentAdmin?._id);
                  return (
                    <tr key={u._id} className="hover:bg-[#D96B38]/5 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <AvatarBadge name={u.name} avatarUrl={u.avatarUrl} size="sm" />
                          <div>
                            <p className="font-bold text-[#1B2440]">{u.name}</p>
                            <p className="text-xs text-[#1B2440]/60">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          aria-label={`Role for ${u.name}`}
                          value={u.role}
                          disabled={busyId === u._id || isSelf}
                          onChange={(e) => handleUserRoleChange(u, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#1B2440]/20 bg-white text-xs font-bold text-[#1B2440] disabled:opacity-60"
                        >
                          <option value="kid">kid</option>
                          <option value="parent">parent</option>
                          <option value="teacher">teacher</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-3">
                        {u.twoFactor?.enabled ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#2F6F48]/12 text-[#2F6F48]">
                            <Shield size={12} /> Enabled
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-[#1B2440]/45">Off</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                            u.isActive
                              ? 'bg-[#2F6F48]/15 text-[#2F6F48]'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          disabled={busyId === u._id || isSelf}
                          onClick={() => handleUserStatusToggle(u)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-45 ${
                            u.isActive
                              ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                              : 'bg-[#2F6F48]/15 text-[#2F6F48] border border-[#2F6F48]/30 hover:bg-[#2F6F48]/25'
                          }`}
                        >
                          {isSelf ? 'Current Admin' : u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {users.length === 0 && !loading && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-[#1B2440]/60">
                      No users matched your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* COURSES TAB */}
      {activeTab === 'courses' && (
        <section className="tiranga-card rounded-3xl p-6 border border-[#1B2440]/15">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1B2440]/15 text-[11px] font-black uppercase tracking-wider text-[#1B2440]/65">
                  <th className="py-3 px-3">Course Title</th>
                  <th className="py-3 px-3">Instructor</th>
                  <th className="py-3 px-3">Track / Age</th>
                  <th className="py-3 px-3">Visibility</th>
                  <th className="py-3 px-3 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2440]/10 text-sm">
                {courses.map((course) => (
                  <tr key={course._id} className="hover:bg-[#D96B38]/5 transition-colors">
                    <td className="py-3 px-3 font-bold text-[#1B2440]">
                      {course.title}
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-[#1B2440]/75">
                      {course.teacher?.name || 'Unassigned'} ({course.teacher?.email || '—'})
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-[#1B2440]/70">
                      {course.track || 'General'} · Ages {course.ageGroup || '7-14'}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                          course.isPublished
                            ? 'bg-[#2F6F48]/15 text-[#2F6F48]'
                            : 'bg-[#D96B38]/15 text-[#D96B38]'
                        }`}
                      >
                        {course.isPublished ? 'Published' : 'Draft / Hidden'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        disabled={busyId === course._id}
                        onClick={() => handleToggleCoursePublish(course)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                          course.isPublished
                            ? 'bg-[#D96B38]/15 text-[#b35c00] border border-[#D96B38]/40 hover:bg-[#D96B38]/25'
                            : 'bg-[#2F6F48] text-white hover:bg-[#2F6F48]/90'
                        }`}
                      >
                        {course.isPublished ? 'Unpublish' : 'Publish'}
                      </button>
                    </td>
                  </tr>
                ))}
                {courses.length === 0 && !loading && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-[#1B2440]/60">
                      No courses found in catalog.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* BILLING TAB */}
      {activeTab === 'billing' && (
        <section className="tiranga-card rounded-3xl p-6 border border-[#1B2440]/15">
          <div className="flex items-center gap-2 mb-4">
            <Receipt size={18} className="text-[#2F6F48]" />
            <h3 className="text-base font-black text-[#1B2440]">Recent Paid Invoices</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1B2440]/15 text-[11px] font-black uppercase tracking-wider text-[#1B2440]/65">
                  <th className="py-3 px-3">Account</th>
                  <th className="py-3 px-3">Description</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2440]/10 text-sm">
                {(overview?.recentInvoices || []).map((inv) => (
                  <tr key={inv._id} className="hover:bg-[#D96B38]/5 transition-colors">
                    <td className="py-3 px-3">
                      <p className="font-bold text-[#1B2440]">{inv.user?.name || 'Parent Account'}</p>
                      <p className="text-xs text-[#1B2440]/60">{inv.user?.email || ''}</p>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-[#1B2440]/80">
                      {inv.description || inv.planName || 'Subscription Plan'}
                    </td>
                    <td className="py-3 px-3 font-black text-[#2F6F48]">
                      {formatCurrency(inv.amountCents)}
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-[#1B2440]/60">
                      {inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
                {(overview?.recentInvoices || []).length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-sm text-[#1B2440]/60">
                      No paid invoices recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
