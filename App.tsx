
import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { QuestionCard } from './components/QuestionCard';
import { Student, Attempt, Question, AttemptItem } from './types';
import { MOCK_QUESTIONS, UI_STRINGS } from './constants';
import { storageService } from './services/storageService';

type View = 'login' | 'dashboard' | 'quiz' | 'result';

const App: React.FC = () => {
  const [view, setView] = useState<View>('login');
  const [student, setStudent] = useState<Student | null>(null);
  const [currentQuestions, setCurrentQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startTime, setStartTime] = useState<number>(0);
  const [lastAttempt, setLastAttempt] = useState<Attempt | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem('current_student');
    if (saved) {
      const s = JSON.parse(saved);
      setStudent(s);
      refreshStats(s.id);
      setView('dashboard');
    }
  }, []);

  const refreshStats = async (studentId: string) => {
    const mIds = await storageService.getMistakeIds(studentId);
    const history = await storageService.getAttemptsByStudent(studentId);
    setMistakeCount(mIds.length);
    setAttemptCount(history.length);
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const class_name = formData.get('class_name') as string;
    
    if (name && class_name) {
      try {
        const s = await storageService.saveStudent(name, class_name);
        setStudent(s);
        localStorage.setItem('current_student', JSON.stringify(s));
        refreshStats(s.id);
        setView('dashboard');
      } catch (err: any) {
        alert(err.message || '登录失败');
      }
    }
  };

  const startQuiz = (questionsToUse: Question[] = MOCK_QUESTIONS) => {
    setCurrentQuestions(questionsToUse);
    setCurrentIndex(0);
    setAnswers({});
    setStartTime(Date.now());
    setView('quiz');
    window.scrollTo(0, 0);
  };

  const handleSubmit = async () => {
    if (!student) return;
    setIsSubmitting(true);

    const duration = Math.floor((Date.now() - startTime) / 1000);
    let totalScore = 0;
    const items: Omit<AttemptItem, 'id' | 'attempt_id'>[] = currentQuestions.map(q => {
      const userAns = answers[q.id] || '';
      const is_correct = q.type === 'choice' ? userAns === q.answer : true; 
      const score = is_correct ? 20 : 0; 
      totalScore += score;
      return { question_id: q.id, user_answer: userAns, is_correct, score };
    });

    try {
      const attempt = await storageService.saveAttempt({
        student_id: student.id,
        score: totalScore,
        total_questions: currentQuestions.length,
        duration_sec: duration
      }, items);

      setLastAttempt(attempt);
      refreshStats(student.id);
      setIsSubmitting(false);
      setView('result');
      window.scrollTo(0, 0);
    } catch (err: any) {
      alert('提交失败: ' + err.message);
      setIsSubmitting(false);
    }
  };

  const showMistakes = async () => {
    if (!student) return;
    const ids = await storageService.getMistakeIds(student.id);
    const mistakeQuestions = MOCK_QUESTIONS.filter(q => ids.includes(q.id));
    if (mistakeQuestions.length > 0) {
      startQuiz(mistakeQuestions);
    } else {
      alert('太棒了！你目前没有错题记录。');
    }
  };

  const logout = () => {
    localStorage.removeItem('current_student');
    setStudent(null);
    setView('login');
  };

  return (
    <Layout title={view === 'quiz' ? `Progress ${currentIndex + 1}/${currentQuestions.length}` : UI_STRINGS.APP_TITLE}>
      
      {view === 'login' && (
        <div className="py-8 space-y-10 animate-in fade-in duration-700">
          <div className="text-center space-y-3">
            <div className="w-24 h-24 bg-blue-600 rounded-[2.5rem] flex items-center justify-center mx-auto shadow-2xl shadow-blue-200 mb-6 rotate-3">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.168.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5S19.832 5.477 21 6.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
            </div>
            <h2 className="text-3xl font-black text-gray-900 tracking-tight">智学练测系统</h2>
            <p className="text-gray-400 text-sm font-medium">STUDY SMART, TRAIN HARD</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-4">
              <div className="group">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1 transition-colors group-focus-within:text-blue-600">Full Name / 姓名</label>
                <input required name="name" type="text" placeholder="请输入真实姓名" className="w-full px-6 py-5 rounded-[1.5rem] bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50/50 outline-none transition-all font-bold shadow-inner" />
              </div>
              <div className="group">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1 transition-colors group-focus-within:text-blue-600">Class Name / 班级</label>
                <input required name="class_name" type="text" placeholder="请输入所属班级" className="w-full px-6 py-5 rounded-[1.5rem] bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50/50 outline-none transition-all font-bold shadow-inner" />
              </div>
            </div>
            <button type="submit" className="w-full bg-blue-600 text-white py-5 rounded-[1.5rem] font-black text-lg shadow-2xl shadow-blue-200 active:scale-95 transition-all mt-4 uppercase tracking-wider">
              {UI_STRINGS.START_BTN}
            </button>
          </form>
        </div>
      )}

      {view === 'dashboard' && student && (
        <div className="space-y-10 py-2 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-blue-600 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-blue-100 relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-4xl font-black mb-1 tracking-tight">{student.name}</h2>
                  <p className="opacity-70 text-xs font-black uppercase tracking-widest">{student.class_name}</p>
                </div>
                <button onClick={logout} className="p-3 bg-white/10 rounded-2xl hover:bg-white/20 transition-all active:scale-90 border border-white/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                </button>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-10">
                <div className="bg-white/10 rounded-3xl p-5 backdrop-blur-xl border border-white/20 shadow-inner">
                  <p className="text-[9px] uppercase font-black tracking-widest opacity-60 mb-2">Mistakes / 错题</p>
                  <p className="text-3xl font-black">{mistakeCount}</p>
                </div>
                <div className="bg-white/10 rounded-3xl p-5 backdrop-blur-xl border border-white/20 shadow-inner">
                  <p className="text-[9px] uppercase font-black tracking-widest opacity-60 mb-2">Attempts / 练习</p>
                  <p className="text-3xl font-black">{attemptCount}</p>
                </div>
              </div>
            </div>
            <div className="absolute top-[-20%] right-[-20%] w-64 h-64 bg-white/10 rounded-full blur-[80px]"></div>
          </div>

          <div className="space-y-5">
            <h3 className="font-black text-2xl text-gray-900 px-1 tracking-tight">练习功能</h3>
            <div className="grid grid-cols-1 gap-4">
              <button onClick={() => startQuiz()} className="flex items-center gap-6 p-7 bg-white border border-gray-100 rounded-[2rem] shadow-sm hover:shadow-xl transition-all active:scale-[0.96] text-left group">
                <div className="w-16 h-16 bg-green-50 rounded-[1.25rem] flex items-center justify-center text-green-600 transition-colors group-hover:bg-green-100">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </div>
                <div className="flex-1">
                  <h4 className="font-black text-gray-900 text-xl mb-1">自由训练</h4>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Comprehensive Practice</p>
                </div>
              </button>

              <button onClick={showMistakes} className="flex items-center gap-6 p-7 bg-white border border-gray-100 rounded-[2rem] shadow-sm hover:shadow-xl transition-all active:scale-[0.96] text-left group">
                <div className="w-16 h-16 bg-red-50 rounded-[1.25rem] flex items-center justify-center text-red-600 transition-colors group-hover:bg-red-100">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.168.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5S19.832 5.477 21 6.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                </div>
                <div className="flex-1">
                  <h4 className="font-black text-gray-900 text-xl mb-1">错题巩固</h4>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Mistake Correction</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'quiz' && (
        <div className="space-y-6 pb-28 animate-in slide-in-from-right-8 duration-500">
          <QuestionCard 
            question={currentQuestions[currentIndex]} 
            userAnswer={answers[currentQuestions[currentIndex].id]}
            onAnswer={(ans) => setAnswers({...answers, [currentQuestions[currentIndex].id]: ans})}
          />
          
          <div className="fixed bottom-8 left-6 right-6 max-w-md mx-auto flex gap-4 z-50">
            <button 
              onClick={() => currentIndex === 0 ? setView('dashboard') : setCurrentIndex(currentIndex - 1)}
              className="flex-1 bg-white text-gray-800 py-5 rounded-[1.5rem] font-black text-sm border-2 border-gray-100 shadow-2xl active:scale-95 transition-all uppercase tracking-widest"
            >
              {currentIndex === 0 ? 'BACK' : 'PREV'}
            </button>

            {currentIndex < currentQuestions.length - 1 ? (
              <button 
                onClick={() => { setCurrentIndex(currentIndex + 1); window.scrollTo(0,0); }}
                className="flex-[2] bg-blue-600 text-white py-5 rounded-[1.5rem] font-black text-sm shadow-2xl shadow-blue-100 active:scale-95 transition-all uppercase tracking-widest"
              >
                {UI_STRINGS.NEXT_BTN}
              </button>
            ) : (
              <button 
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className="flex-[2] bg-green-600 text-white py-5 rounded-[1.5rem] font-black text-sm shadow-2xl shadow-green-100 active:scale-95 transition-all disabled:opacity-50 uppercase tracking-widest"
              >
                {isSubmitting ? 'SENDING...' : 'FINISH'}
              </button>
            )}
          </div>
        </div>
      )}

      {view === 'result' && lastAttempt && (
        <div className="py-4 space-y-10 animate-in zoom-in-95 duration-700">
          <div className="text-center bg-white p-10 rounded-[3rem] border border-gray-100 shadow-2xl shadow-gray-200/50">
            <div className="relative inline-block mb-8">
              <svg className="w-40 h-40 transform -rotate-90">
                <circle cx="80" cy="80" r="72" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-gray-50" />
                <circle cx="80" cy="80" r="72" stroke="currentColor" strokeWidth="12" fill="transparent" 
                  strokeDasharray={452} strokeDashoffset={452 - (452 * lastAttempt.score) / 100}
                  className="text-blue-600 transition-all duration-[1500ms] ease-out" strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-black text-blue-600 leading-none tracking-tighter">{lastAttempt.score}</span>
                <span className="text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] mt-2">Score / 分数</span>
              </div>
            </div>
            
            <h2 className="text-3xl font-black text-gray-900 mb-8 tracking-tight">{UI_STRINGS.RESULT_TITLE}</h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 p-5 rounded-3xl border border-gray-100 shadow-inner">
                <p className="text-[9px] text-gray-400 uppercase font-black tracking-widest mb-2">Duration / 耗时</p>
                <p className="text-lg font-black text-gray-900">{Math.floor(lastAttempt.duration_sec / 60)}m {lastAttempt.duration_sec % 60}s</p>
              </div>
              <div className="bg-gray-50 p-5 rounded-3xl border border-gray-100 shadow-inner">
                <p className="text-[9px] text-gray-400 uppercase font-black tracking-widest mb-2">Accuracy / 准度</p>
                <p className="text-lg font-black text-gray-900">{Math.round((lastAttempt.score / (lastAttempt.total_questions * 20)) * 100)}%</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="font-black text-2xl text-gray-900 px-1 tracking-tight">Review / 题目回顾</h3>
            <div className="space-y-8">
              {currentQuestions.map((q, idx) => (
                <QuestionCard 
                  key={q.id}
                  index={idx}
                  question={q} 
                  userAnswer={answers[q.id]}
                  showFeedback={true}
                  onAnswer={() => {}}
                />
              ))}
            </div>
          </div>

          <button 
            onClick={() => { setView('dashboard'); window.scrollTo(0,0); }} 
            className="w-full bg-blue-600 text-white py-6 rounded-[2rem] font-black text-xl shadow-2xl shadow-blue-200 active:scale-95 transition-all sticky bottom-8 z-50 uppercase tracking-widest"
          >
            GO HOME
          </button>
        </div>
      )}

    </Layout>
  );
};

export default App;
