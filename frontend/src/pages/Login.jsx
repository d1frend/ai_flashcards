import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import api from '../api';

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // URLSearchParams для фастапи
    const formBody = new URLSearchParams();
    formBody.append('username', formData.email);
    formBody.append('password', formData.password);

    try {
      // axios (api.post)
      const response = await api.post('/token', formBody, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });

      const data = response.data; // axios данные в .data
      
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      localStorage.setItem('user_email', formData.email);
      localStorage.setItem('user_role', data.role);

      navigate('/dashboard');

    } catch (err) {
      setError(err.response?.data?.detail || "Неверный email или пароль");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E5E0D8] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-8 md:p-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">С возвращением!</h1>
          <p className="text-gray-500">Войдите в свой аккаунт</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}
          
          <div>
            <label htmlFor="email-input" className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input 
              id="email-input" // <--- ДОБАВИЛИ ID
              type="email" 
              required
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 outline-none focus:border-black transition"
            />
          </div>

          <div>
            <label htmlFor="password-input" className="block text-sm font-medium text-gray-700 mb-2">Пароль</label>
            <div className="relative">
              <input 
                id="password-input" // <--- ДОБАВИЛИ ID
                type={showPassword ? "text" : "password"} 
                required
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="w-full px-4 py-3 rounded-lg border border-gray-200 outline-none focus:border-black transition"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3.5 text-gray-400">
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button disabled={isLoading} className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:bg-gray-800 transition flex justify-center">
            {isLoading ? <Loader2 className="animate-spin" /> : "Войти"}
          </button>
        </form>

        <div className="text-center mt-8">
          <p className="text-gray-600">Нет аккаунта?</p>
          <Link to="/register" className="block mt-2 font-bold text-black hover:underline text-lg">Зарегистрироваться</Link>
        </div>
      </div>
    </div>
  );
}