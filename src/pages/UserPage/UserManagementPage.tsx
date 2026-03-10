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

  // PA3 Custom Dropdown states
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
      const matchesSearch = searchTerm === '' ||
        user.user_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getRoleName(user.role_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
        getStoreName(user.store_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
        getStoreAddress(user.store_id).toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole = filterRole === 'all' || user.role_id === filterRole;
      const matchesStore = filterStore === 'all' || user.store_id === filterStore;

      return matchesSearch && matchesRole && matchesStore;
    })
    .sort((a, b) => {
      let compareValue = 0;

      switch (sortBy) {
        case 'user_id':
          compareValue = a.user_id - b.user_id;
          break;
        case 'username':
          compareValue = a.username.localeCompare(b.username);
          break;
        case 'role_id':
          compareValue = a.role_id - b.role_id;
          break;
        case 'store_id':
          const storeNameA = getStoreName(a.store_id);
          const storeNameB = getStoreName(b.store_id);
          compareValue = storeNameA.localeCompare(storeNameB);
          break;
      }

      return sortOrder === 'asc' ? compareValue : -compareValue;
    });

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen relative bg-[#020617] overflow-hidden">
        <MeteorBackground />
        <div className="text-center z-10 relative">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-cyan-400 mb-4 shadow-[0_0_20px_rgba(34,211,238,0.6)]"></div>
          <div className="text-2xl font-black text-cyan-100 tracking-[0.2em] uppercase">Initializing Matrix...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden relative bg-[#020617] flex flex-col text-white font-sans">
      <MeteorBackground />
      <div className="flex-1 flex flex-col overflow-hidden relative z-10">
        <div className="flex-1 flex flex-col px-12 pt-12 overflow-hidden space-y-8">
          {/* Header Section */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-8 relative z-20">
            <div className="animate-fade-in-down">
              <h1 className="text-6xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-cyan-300 via-blue-400 to-indigo-500 drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)] flex items-center">
                <span className="mr-6 scale-125">👥</span>
                User Management
              </h1>
              <p className="text-cyan-200/40 mt-3 text-sm font-medium uppercase tracking-[0.2em]">Manage system users and permissions</p>
            </div>
            <button
              onClick={() => handleOpenModal()}
              className="group relative bg-gradient-to-r from-cyan-600 to-blue-700 text-white px-8 py-4 rounded-2xl hover:from-cyan-500 hover:to-blue-600 font-bold shadow-[0_0_20px_rgba(8,145,178,0.3)] hover:shadow-[0_0_30px_rgba(8,145,178,0.5)] transform hover:-translate-y-1 transition-all duration-300 flex items-center overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/10 group-hover:bg-white/20 transition-colors"></div>
              <FiPlus className="text-2xl mr-2 relative z-10" />
              <span className="relative z-10">Create New User</span>
            </button>
          </div>

          {error && (
            <div className="backdrop-blur-md bg-red-500/10 border border-red-500/50 text-red-200 px-6 py-4 rounded-2xl mb-8 flex items-center shadow-2xl animate-shake relative z-10">
              <FiAlertTriangle className="text-2xl mr-4 text-red-400" />
              <span className="font-medium tracking-wide">{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10 relative z-10 transition-all">
            <div className="group backdrop-blur-sm bg-white/[0.01] border border-white/5 rounded-3xl p-6 shadow-2xl hover:bg-white/[0.04] transition-all duration-300 border-b-2 border-b-cyan-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-cyan-200/40 text-[10px] font-black uppercase tracking-[0.3em]">Total Users</p>
                  <p className="text-4xl font-black text-white mt-1 group-hover:drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] transition-all">{users.length}</p>
                </div>
                <div className="p-4 bg-cyan-500/[0.02] rounded-2xl group-hover:bg-cyan-500/[0.05] transition-colors">
                  <FiUsers className="text-3xl text-cyan-400/50" />
                </div>
              </div>
            </div>
            <div className="group backdrop-blur-sm bg-white/[0.01] border border-white/5 rounded-3xl p-6 shadow-2xl hover:bg-white/[0.04] transition-all duration-300 border-b-2 border-b-emerald-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-emerald-200/40 text-[10px] font-black uppercase tracking-[0.3em]">Active Users</p>
                  <p className="text-4xl font-black text-white mt-1 group-hover:drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] transition-all">{users.filter(u => u.is_active).length}</p>
                </div>
                <div className="p-4 bg-emerald-500/[0.02] rounded-2xl group-hover:bg-emerald-500/[0.05] transition-colors">
                  <FiUserCheck className="text-3xl text-emerald-400/50" />
                </div>
              </div>
            </div>
            <div className="group backdrop-blur-sm bg-white/[0.01] border border-white/5 rounded-3xl p-6 shadow-2xl hover:bg-white/[0.04] transition-all duration-300 border-b-2 border-b-purple-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-200/40 text-[10px] font-black uppercase tracking-[0.3em]">Admins</p>
                  <p className="text-4xl font-black text-white mt-1 group-hover:drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] transition-all">{users.filter(u => u.role_id === 1).length}</p>
                </div>
                <div className="p-4 bg-purple-500/[0.02] rounded-2xl group-hover:bg-purple-500/[0.05] transition-colors">
                  <FiShield className="text-3xl text-purple-400/50" />
                </div>
              </div>
            </div>
            <div className="group backdrop-blur-sm bg-white/[0.01] border border-white/5 rounded-3xl p-6 shadow-2xl hover:bg-white/[0.04] transition-all duration-300 border-b-2 border-b-amber-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-amber-200/40 text-[10px] font-black uppercase tracking-[0.3em]">Staff Members</p>
                  <p className="text-4xl font-black text-white mt-1 group-hover:drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] transition-all">{users.filter(u => u.role_id === 2 || u.role_id === 3).length}</p>
                </div>
                <div className="p-4 bg-amber-500/[0.02] rounded-2xl group-hover:bg-amber-500/[0.05] transition-colors">
                  <FiBriefcase className="text-3xl text-amber-400/50" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 bg-transparent relative z-10 transition-all duration-700 flex flex-col overflow-hidden">
            {/* Search and Filter Bar - High Energy Upgrade */}
            <div className="p-10 relative">
              <div className="absolute inset-0 bg-white/[0.01] border-b border-white/[0.05] backdrop-blur-md"></div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 relative z-10">
                <div className="lg:col-span-2 group relative">
                  <div className="absolute -inset-[1px] bg-gradient-to-r from-cyan-500/0 via-cyan-500/20 to-cyan-500/0 opacity-0 group-focus-within:opacity-100 transition-opacity duration-700 rounded-2xl blur-sm"></div>
                  <div className="relative">
                    <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400 group-focus-within:animate-pulse" />
                    <input
                      type="text"
                      placeholder="Search by user code, username, role, store name, address..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 bg-black/40 border border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/40 focus:ring-0 transition-all text-white placeholder-white/20 font-sans text-sm tracking-wide"
                    />
                    {/* Scanning line effect */}
                    <div className="absolute bottom-0 left-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent w-full opacity-0 group-focus-within:opacity-100 group-focus-within:animate-scan-fast"></div>
                  </div>
                </div>
                {/* ROLE DROPDOWN */}
                <div className="relative group min-w-[180px]">
                  <div
                    onClick={() => setIsRoleOpen(!isRoleOpen)}
                    className="w-full px-6 py-4 bg-black/40 border border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/40 transition-all text-white/60 font-sans text-sm tracking-wide flex items-center justify-between cursor-pointer hover:bg-white/[0.05] hover:text-white"
                  >
                    <span>{filterRole === 'all' ? 'All Roles' : filterRole === 1 ? 'Admin' : filterRole === 2 ? 'Central Staff' : 'Store Staff'}</span>
                    <FiChevronDown className={`transition-transform duration-300 ${isRoleOpen ? 'rotate-180 text-cyan-400' : 'text-white/20'}`} />
                  </div>

                  {isRoleOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setIsRoleOpen(false)} />
                      <div className="absolute top-full left-0 w-full mt-2 bg-[#020617]/95 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden z-40 shadow-[0_20px_50px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-top-2 duration-200">
                        {[
                          { val: 'all', label: 'All Roles' },
                          { val: 1, label: 'Admin' },
                          { val: 2, label: 'Central Staff' },
                          { val: 3, label: 'Store Staff' }
                        ].map((opt) => (
                          <div
                            key={opt.val}
                            onClick={() => {
                              setFilterRole(opt.val as any);
                              setIsRoleOpen(false);
                            }}
                            className="px-6 py-4 hover:bg-cyan-500/10 hover:text-cyan-400 text-white/60 transition-colors cursor-pointer text-sm font-sans tracking-wide"
                          >
                            {opt.label}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* STORE DROPDOWN */}
                <div className="relative group min-w-[200px]">
                  <div
                    onClick={() => setIsStoreOpen(!isStoreOpen)}
                    className="w-full px-6 py-4 bg-black/40 border border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/40 transition-all text-white/60 font-sans text-sm tracking-wide flex items-center justify-between cursor-pointer hover:bg-white/[0.05] hover:text-white"
                  >
                    <span>{filterStore === 'all' ? 'All Stores' : stores.find(s => s.store_id === filterStore)?.store_name || 'Store'}</span>
                    <FiChevronDown className={`transition-transform duration-300 ${isStoreOpen ? 'rotate-180 text-cyan-400' : 'text-white/20'}`} />
                  </div>

                  {isStoreOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setIsStoreOpen(false)} />
                      <div className="absolute top-full left-0 w-full mt-2 bg-[#020617]/95 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden z-40 shadow-[0_20px_50px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-top-2 duration-200 max-h-64 overflow-y-auto custom-scrollbar">
                        <div
                          onClick={() => {
                            setFilterStore('all');
                            setIsStoreOpen(false);
                          }}
                          className="px-6 py-4 hover:bg-cyan-500/10 hover:text-cyan-400 text-white/60 transition-colors cursor-pointer text-sm font-sans tracking-wide"
                        >
                          All Stores
                        </div>
                        {stores.map(store => (
                          <div
                            key={store.store_id}
                            onClick={() => {
                              setFilterStore(store.store_id);
                              setIsStoreOpen(false);
                            }}
                            className="px-6 py-4 hover:bg-cyan-500/10 hover:text-cyan-400 text-white/60 transition-colors cursor-pointer text-sm font-sans tracking-wide"
                          >
                            {store.store_name}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="flex gap-4">
                  {/* SORT DROPDOWN */}
                  <div className="relative group min-w-[180px]">
                    <div
                      onClick={() => setIsSortOpen(!isSortOpen)}
                      className="w-full px-6 py-4 bg-black/40 border border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/40 transition-all text-white/60 font-sans text-sm tracking-wide flex items-center justify-between cursor-pointer hover:bg-white/[0.05] hover:text-white"
                    >
                      <span>{sortBy === 'user_id' ? 'Sort by ID' : sortBy === 'username' ? 'Sort by Name' : sortBy === 'role_id' ? 'Sort by Role' : 'Sort by Store'}</span>
                      <FiChevronDown className={`transition-transform duration-300 ${isSortOpen ? 'rotate-180 text-cyan-400' : 'text-white/20'}`} />
                    </div>

                    {isSortOpen && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setIsSortOpen(false)} />
                        <div className="absolute top-full left-0 w-full mt-2 bg-[#020617]/95 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden z-40 shadow-[0_20px_50px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-top-2 duration-200">
                          {[
                            { val: 'user_id', label: 'Sort by ID' },
                            { val: 'username', label: 'Sort by Name' },
                            { val: 'role_id', label: 'Sort by Role' },
                            { val: 'store_id', label: 'Sort by Store' }
                          ].map((opt) => (
                            <div
                              key={opt.val}
                              onClick={() => {
                                setSortBy(opt.val as any);
                                setIsSortOpen(false);
                              }}
                              className="px-6 py-4 hover:bg-cyan-500/10 hover:text-cyan-400 text-white/60 transition-colors cursor-pointer text-sm font-sans tracking-wide"
                            >
                              {opt.label}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    className="w-16 h-full bg-cyan-500/10 border border-cyan-500/30 rounded-2xl hover:bg-cyan-500/20 hover:border-cyan-400 transition-all duration-500 flex items-center justify-center text-cyan-400 relative overflow-hidden group/sort"
                  >
                    <div className="absolute inset-0 bg-cyan-400/10 translate-y-full group-hover/sort:translate-y-0 transition-transform duration-500"></div>
                    <span className={`text-xl relative z-10 transform transition-all duration-700 ${sortOrder === 'asc' ? '' : 'rotate-180'}`}>↓</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-auto custom-scrollbar">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-white/[0.01]">
                    <th className="px-10 py-6 text-left text-xs font-bold text-white/40 uppercase tracking-widest border-b border-white/[0.02]">ID</th>
                    <th className="px-10 py-6 text-left text-xs font-bold text-white/40 uppercase tracking-widest border-b border-white/[0.02]">User Code</th>
                    <th className="px-10 py-6 text-left text-xs font-bold text-white/40 uppercase tracking-widest border-b border-white/[0.02]">Username</th>
                    <th className="px-10 py-6 text-left text-xs font-bold text-white/40 uppercase tracking-widest border-b border-white/[0.02]">Role</th>
                    <th className="px-10 py-6 text-left text-xs font-bold text-white/40 uppercase tracking-widest border-b border-white/[0.02]">Store</th>
                    <th className="px-10 py-6 text-left text-xs font-bold text-white/40 uppercase tracking-widest border-b border-white/[0.02]">Status</th>
                    <th className="px-10 py-6 text-left text-xs font-bold text-white/40 uppercase tracking-widest border-b border-white/[0.02]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.01]">
                  {filteredAndSortedUsers.map((user) => (
                    <tr key={user.user_id} className="hover:bg-cyan-500/[0.02] transition-all duration-500 group/row">
                      <td className="px-8 py-6 whitespace-nowrap">
                        <span className="font-mono text-cyan-500/70 group-hover/row:text-cyan-400">#{String(user.user_id).padStart(4, '0')}</span>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap">
                        <span className="font-black text-white tracking-widest bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 group-hover/row:border-cyan-500/30 transition-colors">{user.user_code}</span>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-11 h-11 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center text-white font-bold mr-4 shadow-lg group-hover/row:shadow-cyan-500/20 group-hover/row:scale-110 transition-all duration-300">
                            {user.username.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-bold text-white tracking-tight">{user.username}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap">
                        <span className={`px-4 py-1.5 inline-flex text-xs font-black rounded-full border tracking-widest uppercase ${user.role_id === 1 ? 'bg-rose-500/10 text-rose-400 border-rose-500/30' :
                          user.role_id === 2 ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' :
                            'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          }`}>
                          {getRoleName(user.role_id)}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-col">
                          <span className="text-white font-bold">{getStoreName(user.store_id)}</span>
                          <span className="text-white/40 text-xs mt-1 max-w-[200px] truncate">{getStoreAddress(user.store_id)}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatusClick(user)}
                          className={`relative px-4 py-1.5 inline-flex text-xs font-black rounded-full cursor-pointer transition-all duration-300 overflow-hidden group ${user.is_active ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                        >
                          <span className={`absolute inset-0 opacity-20 ${user.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                          <span className={`absolute inset-0 opacity-0 group-hover:opacity-40 transition-opacity ${user.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                          <span className="relative z-10 tracking-[0.2em]">{user.is_active ? 'Active' : 'Inactive'}</span>
                        </button>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap text-sm font-medium">
                        <div className="flex gap-4">
                          <button
                            onClick={() => handleOpenModal(user)}
                            className="p-2.5 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500 hover:text-white rounded-xl transition-all duration-300 shadow-sm"
                            title="Edit User"
                          >
                            <FiEdit2 className="text-lg" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(user)}
                            className="p-2.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded-xl transition-all duration-300 shadow-sm"
                            title="Delete User"
                          >
                            <FiTrash2 className="text-lg" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredAndSortedUsers.length === 0 && (
                <div className="text-center py-24 bg-white/[0.02]">
                  <div className="text-7xl mb-6 opacity-40">📭</div>
                  <p className="text-cyan-200/50 text-xl font-medium tracking-wide">No users found</p>
                </div>
              )}
            </div>
          </div>

          {/* Footer Section */}
          <div className="py-4 text-center border-t border-white/[0.02]">
            <p className="text-[10px] text-white/20 font-medium tracking-[0.3em] uppercase">
              © 2026 Central Kitchen Management. All rights reserved.
            </p>
          </div>

          {/* Modal Overlay Components */}
          {showModal && (
            <div className="absolute inset-0 bg-[#020617]/80 backdrop-blur-xl flex items-center justify-center z-[100] p-4 animate-fade-in overflow-hidden">
              <div className="bg-[#0f172a] border border-white/10 rounded-[2rem] shadow-[0_0_100px_rgba(34,211,238,0.15)] max-w-lg w-full transform transition-all animate-slide-up overflow-hidden">
                {/* Modal Header */}
                <div className="bg-gradient-to-r from-cyan-600 to-blue-700 text-white p-8 relative">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
                  <h2 className="text-3xl font-black flex items-center relative z-10 tracking-tight">
                    {editingUser ? '✏️ Edit User' : '➕ Create New User'}
                  </h2>
                  <p className="text-cyan-100/60 mt-2 text-sm uppercase tracking-[0.2em] font-bold">Manage system users and permissions</p>
                </div>

                <div className="p-8">
                  {error && (
                    <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 px-5 py-4 rounded-2xl mb-6 flex items-center text-sm">
                      <FiAlertTriangle className="text-xl mr-3 flex-shrink-0" />
                      <span className="font-bold">{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="group">
                      <label className="block text-cyan-200/50 text-xs font-black uppercase tracking-[0.2em] mb-2.5 ml-1 transition-colors group-focus-within:text-cyan-400">
                        User Code
                      </label>
                      <input
                        type="text"
                        value={formData.user_code}
                        onChange={(e) => setFormData({ ...formData, user_code: e.target.value.toUpperCase() })}
                        className="w-full px-5 py-4 bg-black/40 border-2 border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/50 focus:ring-4 focus:ring-cyan-500/10 transition-all text-white font-sans tracking-wide placeholder-white/20"
                        placeholder="e.g. USR-0001"
                        required
                        disabled={!!editingUser}
                      />
                    </div>

                    <div className="group">
                      <label className="block text-cyan-200/50 text-xs font-black uppercase tracking-[0.2em] mb-2.5 ml-1 transition-colors group-focus-within:text-cyan-400">
                        Username
                      </label>
                      <input
                        type="text"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        className="w-full px-5 py-4 bg-black/40 border-2 border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/50 focus:ring-4 focus:ring-cyan-500/10 transition-all text-white placeholder-white/20 font-bold"
                        placeholder="Enter username"
                        required
                      />
                    </div>

                    <div className="group">
                      <label className="block text-cyan-200/50 text-xs font-black uppercase tracking-[0.2em] mb-2.5 ml-1 transition-colors group-focus-within:text-cyan-400">
                        Password {editingUser && <span className="opacity-50">(Leave blank to keep current)</span>}
                      </label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full px-5 py-4 bg-black/40 border-2 border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/50 focus:ring-4 focus:ring-cyan-500/10 transition-all text-white placeholder-white/20"
                        placeholder="••••••••••••"
                        required={!editingUser}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      <div className="group">
                        <label className="block text-cyan-200/50 text-xs font-black uppercase tracking-[0.2em] mb-2.5 ml-1">
                          Role
                        </label>
                        <select
                          value={formData.role_id}
                          onChange={(e) => setFormData({ ...formData, role_id: parseInt(e.target.value) })}
                          className="w-full px-5 py-4 bg-black/40 border-2 border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/50 focus:ring-4 focus:ring-cyan-500/10 transition-all text-white appearance-none cursor-pointer font-bold"
                          required
                        >
                          <option value={1} className="bg-[#0f172a]">Admin</option>
                          <option value={2} className="bg-[#0f172a]">Central Staff</option>
                          <option value={3} className="bg-[#0f172a]">Store Staff</option>
                        </select>
                      </div>

                      <div className="group">
                        <label className="block text-cyan-200/50 text-xs font-black uppercase tracking-[0.2em] mb-2.5 ml-1">
                          Store
                        </label>
                        <select
                          value={formData.store_id || ''}
                          onChange={(e) => setFormData({
                            ...formData,
                            store_id: e.target.value ? parseInt(e.target.value) : null
                          })}
                          className="w-full px-5 py-4 bg-black/40 border-2 border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/50 focus:ring-4 focus:ring-cyan-500/10 transition-all text-white appearance-none cursor-pointer font-bold"
                        >
                          <option value="" className="bg-[#0f172a]">All Stores</option>
                          {stores.map(store => (
                            <option key={store.store_id} value={store.store_id} className="bg-[#0f172a]">
                              {store.store_name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end space-x-4 pt-6">
                      <button
                        type="button"
                        onClick={handleCloseModal}
                        className="px-8 py-4 border-2 border-white/10 text-white/60 rounded-2xl hover:bg-white/5 font-black uppercase tracking-[0.2em] text-xs transition-all duration-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-8 py-4 bg-gradient-to-r from-cyan-600 to-blue-700 text-white rounded-2xl hover:from-cyan-500 hover:to-blue-600 font-black uppercase tracking-[0.2em] text-xs shadow-lg shadow-cyan-900/40 transform hover:-translate-y-1 transition-all duration-300"
                      >
                        {editingUser ? 'Update' : 'Create'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Delete Confirmation Modal */}
          {showDeleteModal && userToDelete && (
            <div className="absolute inset-0 bg-[#020617]/90 backdrop-blur-2xl flex items-center justify-center z-[110] p-4 animate-fade-in overflow-hidden">
              <div className="bg-[#1a0b0b] border border-rose-500/30 rounded-[2.5rem] shadow-[0_0_100px_rgba(244,63,94,0.1)] max-w-md w-full p-10 transform animate-slide-up text-center border-b-4 border-b-rose-500">
                <div className="w-24 h-24 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto mb-8 animate-pulse">
                  <FiTrash2 className="text-5xl text-rose-500" />
                </div>
                <h3 className="text-3xl font-black text-white mb-4 tracking-tighter">Delete User?</h3>
                <p className="text-rose-200/40 text-sm font-medium leading-relaxed mb-10 px-4">
                  Are you sure you want to delete <span className="text-rose-400 font-bold">"{userToDelete.username}"</span>? This action cannot be undone.
                </p>
                <div className="flex gap-4">
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 py-5 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-[0.2em] text-[10px] rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDelete}
                    className="flex-1 py-5 bg-gradient-to-r from-rose-600 to-rose-800 hover:from-rose-500 hover:to-rose-700 text-white font-black uppercase tracking-[0.2em] text-[10px] rounded-2xl shadow-xl shadow-rose-900/40 transition-all font-sans"
                  >
                    Delete User
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Status Toggle Modal */}
          {showStatusModal && userToToggle && (
            <div className="absolute inset-0 bg-[#020617]/90 backdrop-blur-2xl flex items-center justify-center z-[110] p-4 animate-fade-in overflow-hidden">
              <div className="bg-[#0b1a13] border border-cyan-500/30 rounded-[2.5rem] shadow-[0_0_100px_rgba(34,211,238,0.1)] max-w-md w-full p-10 transform animate-slide-up text-center border-b-4 border-b-cyan-500">
                <div className="w-24 h-24 bg-cyan-500/20 rounded-full flex items-center justify-center mx-auto mb-8 animate-pulse">
                  <FiAlertTriangle className="text-5xl text-cyan-500" />
                </div>
                <h3 className="text-3xl font-black text-white mb-4 tracking-tighter">Update Status?</h3>
                <p className="text-cyan-200/40 text-sm font-medium leading-relaxed mb-10 px-4">
                  Are you sure you want to <span className="text-cyan-400 font-bold">{userToToggle.is_active ? 'deactivate' : 'activate'}</span> user <span className="text-white">"{userToToggle.username}"</span>?
                </p>
                <div className="flex gap-4">
                  <button
                    onClick={() => setShowStatusModal(false)}
                    className="flex-1 py-5 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-[0.2em] text-[10px] rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmToggleStatus}
                    className="flex-1 py-5 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 text-white font-black uppercase tracking-[0.2em] text-[10px] rounded-2xl shadow-xl shadow-cyan-900/40 transition-all font-sans"
                  >
                    Confirm Change
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserManagementPage;
