import { Helmet } from 'react-helmet-async';
import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom'; // useParams чтобы взять ID из адреса
import { ArrowLeft, ChevronLeft, ChevronRight, Eye, CheckCircle, RotateCcw, Loader2 } from 'lucide-react';
import api from '../api';

export default function Study() {
  const { deckId } = useParams();
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    const fetchCards = async () => {
      try {
        const response = await api.get(`/decks/${deckId}/cards`);
        setCards(response.data);
      } catch (error) {
        console.error("Ошибка:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCards();
  }, [deckId]);

  // Если загрузка
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" size={40}/></div>;
  }

  // Если карточек нет
  if (cards.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <h2 className="text-xl font-bold mb-4">В этой колоде пока нет карточек</h2>
        <Link to="/dashboard" className="text-blue-600 hover:underline">Вернуться назад</Link>
      </div>
    );
  }

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsFlipped(false);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setIsFlipped(false);
    }
  };

  const progress = ((currentIndex + 1) / cards.length) * 100;
  const currentCard = cards[currentIndex];

  return (
    <div className="min-h-screen bg-white flex flex-col">
      
      {/* --- SEO ОПТИМИЗАЦИЯ СТРАНИЦЫ ОБУЧЕНИЯ --- */}
      <Helmet>
        <title>Изучение колоды #{deckId} | AI Flashcards</title>
        <meta name="description" content={`Изучайте карточки из колоды #${deckId}. Эффективное запоминание с помощью интервального повторения.`} />
        <link rel="canonical" href={`http://localhost:5173/study/${deckId}`} />
        
        {/* JSON-LD Микроразметка (Структурированные данные для Google) */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Course",
            "name": `Учебная колода #${deckId}`,
            "description": "Интерактивные флеш-карточки для обучения",
            "provider": {
              "@type": "Organization",
              "name": "AI Flashcards",
              "sameAs": "http://localhost:5173"
            }
          })}
        </script>
      </Helmet>
      {/* ----------------------------------------- */}
      {/* HEADER */}
      <header className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
        <Link to="/dashboard" className="flex items-center gap-2 text-gray-500 hover:text-black transition">
          <ArrowLeft size={20} />
          <span className="font-medium">Назад</span>
        </Link>
        <div className="flex flex-col items-center w-1/3">
          <span className="text-xs font-medium text-gray-400 mb-1">
            Карточка {currentIndex + 1} из {cards.length}
          </span>
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-[#E5E0D8] transition-all duration-300" style={{ width: `${progress}%` }}></div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-green-600">
          <CheckCircle size={16} /> <span>Учим</span>
        </div>
      </header>

      {/* CARD */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 bg-[#F9FAFB]">
        <div className="relative w-full max-w-3xl aspect-[16/9] bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col items-center justify-center p-12 text-center transition-all duration-500">
            <div className="absolute top-6 right-6 text-gray-300"><RotateCcw size={20} /></div>
            
            <span className="text-xs font-bold tracking-widest text-[#E5E0D8] uppercase mb-4">
                {isFlipped ? "Ответ" : "Вопрос"}
            </span>

            <h2 className="text-2xl md:text-3xl font-medium text-gray-900 leading-tight">
                {/* из базы: фронт - бек*/}
                {isFlipped ? currentCard.back : currentCard.front}
            </h2>

            {isFlipped && <div className="w-16 h-1 bg-[#E5E0D8] mt-6 rounded-full"></div>}
        </div>

        {/* CONTROLS */}
        <div className="mt-8 flex items-center gap-4">
            <button onClick={handlePrev} disabled={currentIndex === 0} className="w-12 h-12 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:text-black disabled:opacity-30">
                <ChevronLeft size={24} />
            </button>

            {!isFlipped ? (
                <button onClick={() => setIsFlipped(true)} className="h-12 px-8 bg-[#E5E0D8] hover:bg-[#dcd6cc] text-black font-medium rounded-full flex items-center gap-2 transition min-w-[160px] justify-center">
                    <Eye size={20} /> Показать ответ
                </button>
            ) : (
                <button onClick={handleNext} disabled={currentIndex === cards.length - 1} className="h-12 px-8 bg-black text-white font-medium rounded-full hover:bg-gray-800 transition min-w-[160px] flex items-center justify-center gap-2">
                    Далее <ChevronRight size={18} />
                </button>
            )}

            <button onClick={handleNext} disabled={currentIndex === cards.length - 1} className="w-12 h-12 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:text-black disabled:opacity-30">
                <ChevronRight size={24} />
            </button>
        </div>
      </main>
    </div>
  );
}