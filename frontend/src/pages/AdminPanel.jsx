import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Check, Loader2, UserCog } from 'lucide-react';
import api from '../api'; 

export default function AdminPanel() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const role = localStorage.getItem('user_role');
    if (role !== 'admin') {
      alert("Доступ запрещен! Только для администраторов.");
      navigate('/dashboard'); 
    } else {
      fetchUsers();
    }
  },[]);

  const fetchUsers = async () => {
    try {
      // api сам подставит токен и обновит его если надо
      const response = await api.get('/admin/users');
      setUsers(response.data); // В axios данные лежат в .data
    } catch (error) {
      console.error("Ошибка:", error);
    } finally {
      setLoading(false);
    }
  };

  const makeAdmin = async (userId) => {
    if (!confirm("Вы уверены, что хотите дать этому пользователю права Админа?")) return;
    
    try {
      // PATCH запрос через axios
      await api.patch(`/admin/users/${userId}/make_admin`);
      
      // обновление список локально
      setUsers(users.map(u => u.id === userId ? { ...u, role: 'admin' } : u));
    } catch (error) {
      alert("Ошибка при смене роли");
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      {/* HEADER */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition">
            <ArrowLeft size={20} />
          </Link>
          <span className="text-xl font-bold text-black flex items-center gap-2">
            <Shield size={24} className="text-red-600" /> Панель Администратора
          </span>
        </div>
      </header>

      {/* CONTENT */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          
          {loading ? (
            <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-gray-400" size={40} /></div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-500">
                  <th className="p-4">ID</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Роль</th>
                  <th className="p-4 text-right">Действия</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                    <td className="p-4 text-gray-500">#{user.id}</td>
                    <td className="p-4 font-medium text-gray-900">{user.email}</td>
                    <td className="p-4">
                      {user.role === 'admin' ? (
                        <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold border border-red-200">
                          ADMIN
                        </span>
                      ) : (
                        <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-xs font-medium border border-blue-100">
                          USER
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      {user.role !== 'admin' && (
                        <button 
                          onClick={() => makeAdmin(user.id)}
                          className="text-sm bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition flex items-center gap-2 ml-auto"
                        >
                          <UserCog size={16} /> Сделать админом
                        </button>
                      )}
                      {user.role === 'admin' && (
                        <span className="text-gray-400 text-sm flex items-center justify-end gap-1">
                          <Check size={16} /> Уже админ
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}