import { Helmet } from 'react-helmet-async';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom'; 
import { LogOut, Plus, FileText, Play, Trash2, Loader2, X, UploadCloud, Download, Search, SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api'; 

export default function Dashboard() {
  const navigate = useNavigate();
  
  // Состояния URL
  const [searchParams, setSearchParams] = useSearchParams();
  
  const searchQuery = searchParams.get('search') || '';
  const sortQuery = searchParams.get('sort') || 'newest';
  const pageQuery = parseInt(searchParams.get('page')) || 1;

  const [decks, setDecks] = useState([]); 
  const[totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const[uploadError, setUploadError] = useState(null);

  const userEmail = localStorage.getItem('user_email') || "Student";
  const userRole = localStorage.getItem('user_role');

  const handleLogout = async () => {
    const refreshToken = localStorage.getItem('refresh_token');
    if (refreshToken) {
      try { await api.post('/logout', { refresh_token: refreshToken }); } 
      catch (e) { console.error(e); }
    }
    localStorage.clear(); 
    navigate('/login');
  }

  // колоды с учетом параметров
  const fetchDecks = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/decks/?search=${searchQuery}&sort_by=${sortQuery}&page=${pageQuery}&limit=5`);
      setDecks(response.data.items); // колоды внутри .items
      setTotalPages(response.data.total_pages);
    } catch (error) { 
      console.error(error); 
    } finally { 
      setLoading(false); 
    }
  };

  // перезагружать колоды при смене url
  useEffect(() => { 
    fetchDecks(); 
  }, [searchQuery, sortQuery, pageQuery]);

  const updateUrlParams = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    if (key !== 'page') newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handleSearchChange = (e) => updateUrlParams('search', e.target.value);
  const handleSortChange = (e) => updateUrlParams('sort', e.target.value);
  const handlePageChange = (newPage) => updateUrlParams('page', newPage);

  const handleDelete = async (deckId) => {
    if (!confirm("Вы уверены, что хотите удалить эту колоду?")) return;
    try {
      await api.delete(`/decks/${deckId}`);
      fetchDecks();
    } catch (error) { alert("Ошибка при удалении"); }
  };

  const handleDownloadFile = async (deckId) => {
    try {
      const response = await api.get(`/decks/${deckId}/file`);
      window.open(response.data.download_url, '_blank');
    } catch (error) { alert(error.response?.data?.detail || "Ошибка при получении файла"); }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append("file", selectedFile);
    try {
      await api.post('/upload-pdf/', formData);
      setIsModalOpen(false);
      setSelectedFile(null);
      fetchDecks();
    } catch (err) { setUploadError("Ошибка: " + (err.response?.data?.detail || err.message)); } 
    finally { setIsUploading(false); }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('ru-RU') : '';

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex flex-col">
      {/* SEO ОПТИМИЗАЦИЯ */}
      <Helmet>
        <title>Мои колоды | AI Flashcards</title>
        <meta name="description" content="Управляйте своими учебными материалами и умными карточками, сгенерированными с помощью AI." />
        <meta property="og:title" content="Мои колоды | AI Flashcards" />
        <meta property="og:description" content="Учебные карточки для быстрого запоминания." />
        <link rel="canonical" href="http://localhost:5173/dashboard" />
      </Helmet>
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <span className="text-xl font-bold text-black">AI Cards</span>
          <div className="flex items-center gap-4">
            {userRole === 'admin' && (
              <Link to="/admin" className="px-3 py-1 bg-red-100 text-red-600 rounded-lg text-sm font-bold border border-red-200 hover:bg-red-200 transition">
                Admin Panel
              </Link>
            )}
            <span className="text-sm font-medium text-gray-700 hidden sm:block">{userEmail}</span>
            <button onClick={handleLogout} className="p-2 text-gray-500 hover:text-black"><LogOut size={20} /></button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 flex-1 w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Мои колоды</h1>
            <p className="text-gray-500 text-sm mt-1">Управляйте своими учебными материалами</p>
          </div>

          {/* ПАНЕЛЬ ФИЛЬТРОВ */}
          <div className="flex items-center gap-3">
            {/* Поиск */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Поиск по названию..." 
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-black transition w-full md:w-64"
              />
            </div>
            
            {/* Сортировка */}
            <div className="relative flex items-center bg-white border border-gray-200 rounded-lg pr-3">
              <div className="pl-3 py-2 text-gray-400"><SlidersHorizontal size={18} /></div>
              <select 
                value={sortQuery} 
                onChange={handleSortChange}
                className="py-2 bg-transparent text-sm focus:outline-none cursor-pointer"
              >
                <option value="newest">Сначала новые</option>
                <option value="oldest">Сначала старые</option>
                <option value="title_asc">По алфавиту (А-Я)</option>
                <option value="title_desc">По алфавиту (Я-А)</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-gray-400" size={40} /></div> : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {/*  h-72, как у карточек */}
              {pageQuery === 1 && !searchQuery && (
                <button onClick={() => setIsModalOpen(true)} className="flex flex-col items-center justify-center h-72 bg-white border-2 border-dashed border-gray-300 rounded-xl hover:border-black transition">
                  <div className="w-14 h-14 bg-[#E5E0D8] rounded-full flex items-center justify-center mb-4"><Plus size={28} className="text-black" /></div>
                  <span className="text-lg font-semibold">Загрузить PDF</span>
                </button>
              )}

              {decks.length === 0 && (pageQuery !== 1 || searchQuery) ? (
                <div className="col-span-full py-10 text-center text-gray-500">Колоды не найдены</div>
              ) : (
                  decks.map((deck) => (
                <div key={deck.id} className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-72 overflow-hidden hover:shadow-md transition">
                  
                  {/*  ОБЛОЖКА ОТ Pixabay */}
                  <div className="h-28 w-full bg-gray-200 relative shrink-0">
                    {deck.cover_url ? (
                      <img 
                        src={deck.cover_url} 
                        alt={`Обложка для ${deck.title}`} 
                        className="w-full h-full object-cover"
                        loading="lazy" 
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-r from-blue-100 to-purple-100 flex items-center justify-center">
                        <FileText size={32} className="text-gray-400" />
                      </div>
                    )}
                    
                    <button 
                      onClick={() => handleDownloadFile(deck.id)} 
                      title="Скачать исходный PDF" 
                      className="absolute top-2 right-2 p-2 bg-white/80 backdrop-blur text-blue-600 hover:bg-white rounded-lg transition shadow-sm"
                    >
                      <Download size={18} />
                    </button>
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <span className="bg-gray-100 text-gray-600 text-xs font-medium px-2.5 py-1 rounded-full w-max mb-2">
                      AI Generated
                    </span>
                    <h3 className="text-lg font-bold text-gray-900 mb-1 line-clamp-1" title={deck.title}>
                      {deck.title}
                    </h3>
                    <p className="text-sm text-gray-400">Создано: {formatDate(deck.created_at)}</p>
                    
                    {/* ИСПРАВЛЕНО: mt-auto жестко прижимает этот блок к нижнему краю */}
                    <div className="flex gap-2 mt-auto pt-4 border-t border-gray-50">
                      <Link to={`/study/${deck.id}`} className="flex-1 bg-[#E5E0D8] text-black font-medium py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-[#dcd6cc] transition">
                        <Play size={16} fill="black" /> Учить
                      </Link>
                      <button onClick={() => handleDelete(deck.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
              )}
            </div>

            {/* ПАГИНАЦИЯ */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-auto pt-4 border-t border-gray-200">
                <button 
                  onClick={() => handlePageChange(pageQuery - 1)} 
                  disabled={pageQuery <= 1}
                  className="p-2 border border-gray-200 bg-white rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
                >
                  <ChevronLeft size={20} />
                </button>
                <span className="text-sm font-medium text-gray-600">
                  Страница {pageQuery} из {totalPages}
                </span>
                <button 
                  onClick={() => handlePageChange(pageQuery + 1)} 
                  disabled={pageQuery >= totalPages}
                  className="p-2 border border-gray-200 bg-white rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Модальное окно загрузки (без изменений) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 relative">
            <button onClick={() => { setIsModalOpen(false); setUploadError(null); setSelectedFile(null); }} className="absolute top-4 right-4 text-gray-400 hover:text-black"><X size={24} /></button>
            <h2 className="text-xl font-bold mb-1">Загрузка лекции</h2>
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 flex flex-col items-center justify-center bg-gray-50 mb-6 mt-4">
               <UploadCloud size={40} className="text-gray-400 mb-3" />
               <input type="file" accept=".pdf" onChange={(e) => {setSelectedFile(e.target.files[0]); setUploadError(null);}} className="hidden" id="pdf-upload" disabled={isUploading} />
               <label htmlFor="pdf-upload" className="cursor-pointer bg-white border border-gray-200 px-4 py-2 rounded-lg font-medium shadow-sm">{selectedFile ? "Файл выбран" : "Выбрать файл"}</label>
               <span className="text-xs text-gray-400 mt-2">{selectedFile ? selectedFile.name : "PDF до 10MB"}</span>
            </div>
            {uploadError && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{uploadError}</div>}
            <button onClick={handleUpload} disabled={!selectedFile || isUploading} className="w-full bg-black text-white py-3 rounded-xl font-medium flex justify-center gap-2">
              {isUploading ? <><Loader2 className="animate-spin" /> Анализирую...</> : "Сгенерировать"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}