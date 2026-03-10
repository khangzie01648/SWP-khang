import { useState, useEffect } from 'react';
import { userService } from '@/api/services/userService';
import { storeService } from '@/api/services/storeService';
import { User, UserCreateRequest, UserUpdateRequest, Store } from '@/api/types';
import MeteorBackground from '@/components/MeteorBackground/MeteorBackground';
import { FiUsers, FiUserCheck, FiShield, FiBriefcase, FiSearch, FiEdit2, FiTrash2, FiPlus, FiAlertTriangle, FiChevronDown } from 'react-icons/fi';

const UserManagementPage = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Search & Filter Logic from User Snippet
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<number | 'all'>('all');
  const [filterStore, setFilterStore] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<'user_id' | 'username' | 'role_id' | 'store_id'>('user_id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Confirmation Modals States
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [userToToggle, setUserToToggle] = useState<User | null>(null);

  // Dropdown UI States
  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const [isStoreOpen, setIsStoreOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);

  const [formData, setFormData] = useState<UserCreateRequest | UserUpdateRequest>({
    user_code: '',
    username: '',
    password: '',
    role_id: 2,
    store_id: null,
    is_active: true,
  });

  // Debounce search input (500ms logic from User Snippet)
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    loadUsers();
    loadStores();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await userService.getAllUsers();
      setUsers(data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const loadStores = async () => {
    try {
      const response = await storeService.getStores({ is_active: true });
      if (response.success) {
        setStores(response.data);
      }
    } catch (err: any) {
      console.error('Failed to load stores:', err);
    }
  };

  const handleOpenModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        user_code: user.user_code,
        username: user.username,
        password: '',
        role_id: user.role_id,
        store_id: user.store_id,
        is_active: user.is_active,
      });
    } else {
      setEditingUser(null);
      setFormData({
        user_code: '',
        username: '',
        password: '',
        role_id: 2,
        store_id: null,
        is_active: true,
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormData({
      user_code: '',
      username: '',
      password: '',
      role_id: 2,
      store_id: null,
      is_active: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editingUser) {
        const updateData: UserUpdateRequest = { ...formData };
        if (!updateData.password) {
          delete updateData.password;
        }
        delete (updateData as any).user_code;
        await userService.updateUser(editingUser.user_id, updateData);
      } else {
        const createData = { ...formData } as UserCreateRequest;
        const userCodePattern = /^USR-\d{4}$/;
        if (!createData.user_code || !userCodePattern.test(createData.user_code.toUpperCase())) {
          setError('User code must be in format USR-XXXX (e.g., USR-0001)');
          return;
        }
        createData.user_code = createData.user_code.toUpperCase();
        await userService.createUser(createData);
      }

      handleCloseModal();
      loadUsers();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save user');
    }
  };

  const handleDeleteClick = (user: User) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    try {
      await userService.deleteUser(userToDelete.user_id);
      setShowDeleteModal(false);
      setUserToDelete(null);
      loadUsers();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete user');
      setShowDeleteModal(false);
    }
  };

  const handleToggleStatusClick = (user: User) => {
    setUserToToggle(user);
    setShowStatusModal(true);
  };

  const confirmToggleStatus = async () => {
    if (!userToToggle) return;
    const action = userToToggle.is_active ? 'deactivate' : 'activate';
    try {
      await userService.updateUser(userToToggle.user_id, { is_active: !userToToggle.is_active });
      setShowStatusModal(false);
      setUserToToggle(null);
      loadUsers();
    } catch (err: any) {
      setError(err.response?.data?.message || `Failed to ${action} user`);
      setShowStatusModal(false);
    }
  };

  const getRoleName = (roleId: number) => {
    const roles: Record<number, string> = {
      1: 'Admin',
      2: 'Central Staff',
      3: 'Store Staff',
    };
    return roles[roleId] || 'Unknown';
  };

  const getStoreName = (storeId: number | null) => {
    if (!storeId) return '-';
    const store = stores.find(s => s.store_id === storeId);
    return store ? store.store_name : `Store #${storeId}`;
  };

  const getStoreAddress = (storeId: number | null) => {
    if (!storeId) return '-';
    const store = stores.find(s => s.store_id === storeId);
    return store ? store.store_address : '-';
  };

  const filteredAndSortedUsers = users
    .filter(user => {
      const searchTermLower = searchTerm.toLowerCase();
      const matchesSearch = searchTerm === '' ||
        user.user_code.toLowerCase().includes(searchTermLower) ||
        user.username.toLowerCase().includes(searchTermLower) ||
        getRoleName(user.role_id).toLowerCase().includes(searchTermLower) ||
        getStoreName(user.store_id).toLowerCase().includes(searchTermLower) ||
        getStoreAddress(user.store_id).toLowerCase().includes(searchTermLower);

      const matchesRole = filterRole === 'all' || user.role_id === filterRole;
      const matchesStore = filterStore === 'all' || user.store_id === filterStore;

      return matchesSearch && matchesRole && matchesStore;
    })
    .sort((a, b) => {
      let compareValue = 0;
      switch (sortBy) {
        case 'user_id': compareValue = a.user_id - b.user_id; break;
        case 'username': compareValue = a.username.localeCompare(b.username); break;
        case 'role_id': compareValue = a.role_id - b.role_id; break;
        case 'store_id': compareValue = getStoreName(a.store_id).localeCompare(getStoreName(b.store_id)); break;
      }
      return sortOrder === 'asc' ? compareValue : -compareValue;
    });

  const meteorVariables = {
    '--meteor-bg': 'transparent',
    '--meteor-head': '#2563eb', // Blue 600
    '--meteor-tail-start': 'rgba(37, 99, 235, 0.7)',
    '--meteor-tail-mid': 'rgba(6, 182, 212, 0.3)', // Cyan 500
    '--meteor-tail-end': 'rgba(6, 182, 212, 0)',
    '--star-color': 'rgba(148, 163, 184, 0.2)', // Slate 400
  } as React.CSSProperties;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen relative bg-sky-50 overflow-hidden">
        <div className="absolute inset-0" style={meteorVariables}>
          <MeteorBackground />
        </div>
        <div className="text-center z-10 relative">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-sky-500 mb-4 shadow-[0_0_25px_rgba(37,99,235,0.2)]"></div>
          <div className="text-2xl font-black text-sky-900 tracking-[0.2em] uppercase">Loading System...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden relative bg-gradient-to-br from-[#f0f9ff] via-[#e8f4fd] to-[#f5fbff] flex flex-col text-slate-800 font-sans">
      <div className="absolute inset-0 z-0 overflow-hidden" style={meteorVariables}>
        <MeteorBackground />
      </div>

      <div className="flex-1 flex flex-col overflow-hidden relative z-10 px-12 pt-12">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 animate-fade-in-down gap-6">
          <div>
            <h1 className="text-6xl font-black tracking-tighter text-slate-900 drop-shadow-[0_2px_10px_rgba(37,99,235,0.1)] flex items-center">
              <span className="mr-6 scale-125 filter drop-shadow-[0_0_15px_rgba(37,99,235,0.2)]">👥</span>
              User Management
            </h1>
            <p className="text-sky-600/60 mt-3 text-sm font-bold uppercase tracking-[0.2em] ml-1">Manage system users and permissions</p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="group relative bg-slate-900 text-white px-10 py-5 rounded-[1.5rem] hover:bg-slate-800 font-black shadow-[0_15px_30px_rgba(15,23,42,0.15)] transform hover:-translate-y-1.5 transition-all duration-300 flex items-center overflow-hidden active:scale-95"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-sky-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <FiPlus className="text-2xl mr-3 relative z-10" />
            <span className="relative z-10 tracking-widest uppercase text-xs font-black">Create New User</span>
          </button>
        </div>

        {error && (
          <div className="backdrop-blur-sm bg-rose-500/5 border border-rose-500/20 text-rose-600 px-8 py-5 rounded-[2rem] mb-8 flex items-center shadow-lg animate-shake relative z-10 font-bold overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-2 bg-rose-500"></div>
            <FiAlertTriangle className="text-2xl mr-5" />
            <span className="tracking-wide font-black uppercase text-xs">{error}</span>
          </div>
        )}

        {/* Stats Cards - Preservation of Labels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10 relative z-10 font-sans">
          {[
            { label: 'Total Users', value: users.length, icon: FiUsers, color: 'sky' },
            { label: 'Active Users', value: users.filter(u => u.is_active).length, icon: FiUserCheck, color: 'emerald' },
            { label: 'Admins', value: users.filter(u => u.role_id === 1).length, icon: FiShield, color: 'indigo' },
            { label: 'Staff Members', value: users.filter(u => u.role_id === 2 || u.role_id === 3).length, icon: FiBriefcase, color: 'amber' }
          ].map((stat, i) => (
            <div key={i} className="group backdrop-blur-[2px] bg-white/10 border border-white/60 rounded-[2.5rem] p-8 shadow-[0_4px_20px_rgba(37,99,235,0.03)] hover:bg-white/20 transition-all duration-500 overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent"></div>
              <div className="flex items-center justify-between relative z-10">
                <div>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.4em] mb-2">{stat.label}</p>
                  <p className="text-5xl font-black text-slate-800 tracking-tighter">{stat.value}</p>
                </div>
                <div className={`p-5 bg-${stat.color}-500/5 rounded-[2rem] group-hover:scale-110 transition-all duration-500`}>
                  <stat.icon className={`text-3xl text-${stat.color}-500/60`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Search & Main Table - Following requested Naming strictly */}
        <div className="backdrop-blur-[2px] bg-white/10 border border-white/60 rounded-[3rem] shadow-[0_15px_50px_rgba(37,99,235,0.02)] flex-1 flex flex-col overflow-hidden mb-12 relative z-10">
          <div className="p-8 pb-4 flex flex-col lg:flex-row gap-6">
            <div className="lg:col-span-2 group relative flex-1">
              <div className="relative">
                <FiSearch className="absolute left-6 top-1/2 -translate-y-1/2 text-sky-400" />
                <input
                  type="text"
                  placeholder="Search by username, role, store name, address..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pl-16 pr-6 py-5 bg-white/20 border border-white/60 rounded-[2rem] focus:outline-none focus:bg-white/40 font-sans text-sm tracking-wide text-slate-700 placeholder-slate-400 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              {/* Dropdowns logic & Naming */}
              <div className="relative group min-w-[180px]">
                <div
                  onClick={() => setIsRoleOpen(!isRoleOpen)}
                  className="w-full px-8 py-5 bg-white/20 border border-white/60 rounded-[2rem] text-slate-500 font-sans text-xs font-black tracking-[0.2em] flex items-center justify-between cursor-pointer hover:bg-white/40 transition-all uppercase"
                >
                  <span>{filterRole === 'all' ? 'All Roles' : getRoleName(filterRole)}</span>
                  <FiChevronDown className={`transition-transform duration-300 ${isRoleOpen ? 'rotate-180 text-sky-500' : 'text-slate-300'}`} />
                </div>
                {isRoleOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsRoleOpen(false)} />
                    <div className="absolute top-[calc(100%+12px)] left-0 w-full bg-white/95 backdrop-blur-2xl border border-white rounded-[2rem] py-4 shadow-[0_20px_50px_rgba(0,0,0,0.08)] z-50 animate-in fade-in slide-in-from-top-4 duration-300">
                      {['all', 1, 2, 3].map((role) => (
                        <div
                          key={role}
                          onClick={() => { setFilterRole(role as any); setIsRoleOpen(false); }}
                          className="px-8 py-4 cursor-pointer hover:bg-sky-50 text-slate-500 hover:text-sky-600 font-black text-[10px] tracking-[0.3em] uppercase transition-all"
                        >
                          {role === 'all' ? 'All Roles' : getRoleName(role as number)}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="relative group min-w-[200px]">
                <div
                  onClick={() => setIsStoreOpen(!isStoreOpen)}
                  className="w-full px-8 py-5 bg-white/20 border border-white/60 rounded-[2rem] text-slate-500 font-sans text-xs font-black tracking-[0.2em] flex items-center justify-between cursor-pointer hover:bg-white/40 transition-all uppercase"
                >
                  <span>{filterStore === 'all' ? 'All Stores' : stores.find(s => s.store_id === filterStore)?.store_name}</span>
                  <FiChevronDown className={`transition-transform duration-300 ${isStoreOpen ? 'rotate-180 text-sky-500' : 'text-slate-300'}`} />
                </div>
                {isStoreOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsStoreOpen(false)} />
                    <div className="absolute top-[calc(100%+12px)] left-0 w-full bg-white/95 backdrop-blur-2xl border border-white rounded-[2rem] py-4 shadow-[0_20px_50px_rgba(0,0,0,0.08)] z-50 max-h-64 overflow-y-auto custom-scrollbar">
                      <div onClick={() => { setFilterStore('all'); setIsStoreOpen(false); }} className="px-8 py-4 cursor-pointer hover:bg-sky-50 text-slate-500 hover:text-sky-600 font-black text-[10px] tracking-[0.3em] uppercase transition-all">All Stores</div>
                      {stores.map(s => (
                        <div key={s.store_id} onClick={() => { setFilterStore(s.store_id); setIsStoreOpen(false); }} className="px-8 py-4 cursor-pointer hover:bg-sky-50 text-slate-500 hover:text-sky-600 font-black text-[10px] tracking-[0.3em] uppercase transition-all">{s.store_name}</div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="relative group min-w-[150px]">
                <div
                  onClick={() => setIsSortOpen(!isSortOpen)}
                  className="w-full px-8 py-5 bg-white/20 border border-white/60 rounded-[2rem] text-slate-500 font-sans text-xs font-black tracking-[0.2em] flex items-center justify-between cursor-pointer hover:bg-white/40 transition-all uppercase"
                >
                  <span>{sortOrder === 'asc' ? 'A-Z' : 'Z-A'}</span>
                  <FiChevronDown className={`transition-transform duration-300 ${isSortOpen ? 'rotate-180 text-sky-500' : 'text-slate-300'}`} />
                </div>
                {isSortOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsSortOpen(false)} />
                    <div className="absolute top-[calc(100%+12px)] left-0 w-full bg-white/95 backdrop-blur-2xl border border-white rounded-[2rem] py-4 shadow-[0_20px_50px_rgba(0,0,0,0.08)] z-50 overflow-hidden">
                      <div onClick={() => { setSortBy('user_id'); setSortOrder('asc'); setIsSortOpen(false); }} className="px-8 py-4 cursor-pointer hover:bg-sky-50 text-slate-500 hover:text-sky-600 font-black text-[10px] tracking-[0.3em] uppercase transition-all">By ID</div>
                      <div onClick={() => { setSortBy('username'); setSortOrder('asc'); setIsSortOpen(false); }} className="px-8 py-4 cursor-pointer hover:bg-sky-50 text-slate-500 hover:text-sky-600 font-black text-[10px] tracking-[0.3em] uppercase transition-all">By Username</div>
                      <div onClick={() => { setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); setIsSortOpen(false); }} className="px-8 py-4 cursor-pointer hover:bg-sky-50 text-slate-500 hover:text-sky-600 font-black text-[10px] tracking-[0.3em] uppercase border-t border-slate-50">Toggle Sort</div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-auto custom-scrollbar px-6">
            <table className="min-w-full border-separate border-spacing-y-4">
              <thead>
                <tr>
                  {/* Strict Naming as per User Request */}
                  <th className="px-8 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-[0.2em]">ID</th>
                  <th className="px-8 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Username</th>
                  <th className="px-8 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Role</th>
                  <th className="px-8 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Store Name</th>
                  <th className="px-8 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Store Address</th>
                  <th className="px-8 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Status</th>
                  <th className="px-8 py-3 text-center text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedUsers.map((user) => (
                  <tr key={user.user_id} className="group transition-all duration-300">
                    <td className="px-8 py-6 bg-white/10 group-hover:bg-white/30 rounded-l-[1.5rem] border-y border-l border-white/40 transition-all first:border-l-0">
                      <span className="text-slate-500 font-mono text-sm font-bold">#{String(user.user_id).padStart(4, '0')}</span>
                    </td>
                    <td className="px-8 py-6 bg-white/10 group-hover:bg-white/30 border-y border-white/40 transition-all">
                      <div className="flex items-center">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-lg shadow-blue-200/50 transition-transform">
                          {user.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="ml-5 flex flex-col">
                          <span className="font-black text-slate-800 tracking-tight text-lg leading-tight">{user.username}</span>
                          <span className="text-sky-600 text-[10px] font-black tracking-widest uppercase mt-1">Code: {user.user_code}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6 bg-white/10 group-hover:bg-white/30 border-y border-white/40 transition-all">
                      <div className={`px-4 py-1.5 rounded-full text-xs font-black tracking-wider uppercase border flex items-center w-fit ${user.role_id === 1 ? 'bg-rose-50 text-rose-500 border-rose-100/30' :
                          user.role_id === 2 ? 'bg-sky-50 text-sky-600 border-sky-100/30' :
                            'bg-emerald-50 text-emerald-600 border-emerald-100/30'
                        }`}>
                        {getRoleName(user.role_id)}
                      </div>
                    </td>
                    <td className="px-8 py-6 bg-white/10 group-hover:bg-white/30 border-y border-white/40 transition-all">
                      <span className="text-slate-900 font-black text-sm tracking-tight">{getStoreName(user.store_id)}</span>
                    </td>
                    <td className="px-8 py-6 bg-white/10 group-hover:bg-white/30 border-y border-white/40 transition-all">
                      <span className="text-slate-500 text-xs font-bold tracking-tight truncate max-w-[200px] block">{getStoreAddress(user.store_id)}</span>
                    </td>
                    <td className="px-8 py-6 bg-white/10 group-hover:bg-white/30 border-y border-white/40 transition-all">
                      <button onClick={() => handleToggleStatusClick(user)} className={`px-5 py-2.5 rounded-xl text-xs font-black tracking-wider transition-all hover:scale-105 uppercase ${user.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        {user.is_active ? '✓ Active' : '✗ Inactive'}
                      </button>
                    </td>
                    <td className="px-8 py-6 bg-white/10 group-hover:bg-white/30 border-y border-r border-white/40 rounded-r-[1.5rem] text-center transition-all last:border-r-0">
                      <div className="flex items-center justify-center gap-3">
                        <button onClick={() => handleOpenModal(user)} className="w-11 h-11 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 hover:text-sky-500 hover:bg-sky-50 transition-all shadow-sm"><FiEdit2 /></button>
                        <button onClick={() => handleDeleteClick(user)} className="w-11 h-11 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all shadow-sm"><FiTrash2 /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredAndSortedUsers.length === 0 && (
              <div className="text-center py-32">
                <div className="text-8xl mb-6 opacity-20">📭</div>
                <p className="text-slate-400 text-xl font-black tracking-widest uppercase">No users found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/10 backdrop-blur-md flex items-center justify-center z-[150] p-6 animate-fade-in">
          <div className="bg-white/95 border border-white rounded-[3rem] shadow-[0_50px_100px_rgba(0,0,0,0.1)] max-w-2xl w-full transform animate-slide-up overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-10 relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-sky-400/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
              <h2 className="text-4xl font-black tracking-tighter relative z-10">{editingUser ? '✏️ Edit User' : '➕ Create New User'}</h2>
              <p className="text-sky-400/50 mt-3 text-sm uppercase tracking-[0.3em] font-black relative z-10">Configure system access parameters</p>
            </div>
            <div className="p-10">
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-8">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-4 ml-1">User Code</label>
                    <input type="text" value={formData.user_code} onChange={(e) => setFormData({ ...formData, user_code: e.target.value.toUpperCase() })} className="w-full px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-sky-500/50 focus:bg-white text-slate-700 font-mono font-bold transition-all disabled:opacity-50" placeholder="USR-XXXX" disabled={!!editingUser} required />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-4 ml-1">Username</label>
                    <input type="text" value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} className="w-full px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-sky-500/50 focus:bg-white text-slate-700 font-bold transition-all" placeholder="Enter username" required />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-4 ml-1">Password {editingUser && <span className="text-[8px] text-slate-400 ml-2">(leave blank to keep current)</span>}</label>
                    <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-sky-500/50 focus:bg-white text-slate-700 transition-all font-mono" placeholder="••••••••••••" required={!editingUser} />
                  </div>
                </div>
                <div className="space-y-8">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-4 ml-1">Role</label>
                    <div className="relative">
                      <select value={formData.role_id} onChange={(e) => setFormData({ ...formData, role_id: parseInt(e.target.value) })} className="w-full px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-sky-500/50 focus:bg-white text-slate-700 font-black appearance-none cursor-pointer tracking-wider">
                        <option value={1}>👑 Admin</option>
                        <option value={2}>💼 Central Staff</option>
                        <option value={3}>👤 Store Staff</option>
                      </select>
                      <FiChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-4 ml-1">Store Name</label>
                    <div className="relative">
                      <select value={formData.store_id || ''} onChange={(e) => setFormData({ ...formData, store_id: e.target.value ? parseInt(e.target.value) : null })} className="w-full px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-sky-500/50 focus:bg-white text-slate-700 font-black appearance-none cursor-pointer tracking-wider">
                        <option value="">No Store</option>
                        {stores.map(s => <option key={s.store_id} value={s.store_id}>{s.store_name.toUpperCase()}</option>)}
                      </select>
                      <FiChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-5 pt-10">
                    <button type="button" onClick={handleCloseModal} className="px-10 py-5 text-slate-400 font-black uppercase text-[10px] tracking-[0.3em] hover:bg-slate-50 rounded-2xl transition-all">Cancel</button>
                    <button type="submit" className="px-10 py-5 bg-slate-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.3em] hover:bg-slate-800 shadow-xl shadow-slate-200 transition-all active:scale-95">Complete</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modals - Naming Adjusted */}
      {showDeleteModal && userToDelete && (
        <div className="fixed inset-0 bg-slate-900/10 backdrop-blur-md flex items-center justify-center z-[200] p-6">
          <div className="bg-white/95 border border-rose-100 rounded-[3rem] shadow-[0_50px_100px_rgba(244,63,94,0.1)] max-w-md w-full p-12 text-center border-b-[8px] border-b-rose-500 animate-slide-up">
            <div className="w-24 h-24 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-10 shadow-lg shadow-rose-100"><FiTrash2 className="text-4xl text-rose-500" /></div>
            <h3 className="text-4xl font-black text-slate-900 mb-4 tracking-tighter">Delete User</h3>
            <p className="text-slate-400 text-sm font-bold mb-10 px-6">Are you sure you want to delete user <span className="text-rose-500">"{userToDelete.username}"</span>? This action cannot be undone.</p>
            <div className="flex gap-5">
              <button onClick={() => setShowDeleteModal(false)} className="flex-1 py-5 bg-slate-50 text-slate-400 font-black uppercase text-[10px] rounded-[1.5rem] tracking-[0.3em] hover:bg-slate-100 transition-all">Cancel</button>
              <button onClick={confirmDelete} className="flex-1 py-5 bg-rose-600 text-white font-black uppercase text-[10px] rounded-[1.5rem] shadow-xl shadow-rose-200 tracking-[0.3em] hover:bg-rose-700 transition-all active:scale-95">Confirm</button>
            </div>
          </div>
        </div>
      )}

      {showStatusModal && userToToggle && (
        <div className="fixed inset-0 bg-sky-900/10 backdrop-blur-md flex items-center justify-center z-[200] p-6">
          <div className="bg-white/95 border border-sky-100 rounded-[3rem] shadow-[0_50px_100px_rgba(14,165,233,0.1)] max-w-md w-full p-12 text-center border-b-[8px] border-b-sky-500 animate-slide-up">
            <div className="w-24 h-24 bg-sky-50 rounded-full flex items-center justify-center mx-auto mb-10 shadow-lg shadow-sky-100"><FiAlertTriangle className="text-4xl text-sky-500" /></div>
            <h3 className="text-4xl font-black text-slate-900 mb-4 tracking-tighter">Update status</h3>
            <p className="text-slate-400 text-sm font-bold mb-10 px-6">Are you sure you want to {userToToggle.is_active ? 'deactivate' : 'activate'} user <span className="text-sky-600">"{userToToggle.username}"</span>?</p>
            <div className="flex gap-5">
              <button onClick={() => setShowStatusModal(false)} className="flex-1 py-5 bg-slate-50 text-slate-400 font-black uppercase text-[10px] rounded-[1.5rem] tracking-[0.3em] hover:bg-slate-100 transition-all">Cancel</button>
              <button onClick={confirmToggleStatus} className="flex-1 py-5 bg-sky-600 text-white font-black uppercase text-[10px] rounded-[1.5rem] shadow-xl shadow-sky-200 tracking-[0.3em] hover:bg-sky-700 transition-all active:scale-95">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagementPage;
