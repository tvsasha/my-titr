import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './App.css';

const QR_CODE_URL = "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=https://t.me/your_bot";
const QR_CODE_URL2 = "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=https://t.me/your_channel";
const PHOTO_FALLBACK = 'https://via.placeholder.com/1200x800/1a1a2e/ffffff?text=Фото+недоступно';
const TELEGRAM_AVATAR_FALLBACK = 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Telegram_2019_Logo.svg/120px-Telegram_2019_Logo.svg.png';

const ConfettiBoom = ({ stage }) => {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const particles = useRef([]);

  useEffect(() => {
    if (stage !== 'one' && stage !== 'three') {
      particles.current = [];
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    // СОЗДАЕМ ВЗРЫВ
    const newParticles = Array.from({ length: 250 }).map(() => {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 20 + 5; 
      return {
        x: canvas.width / 2,
        y: canvas.height / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.3,
        friction: 0.96,
        size: Math.random() * 12 + 6,
        color: `hsl(${Math.random() * 360}, 100%, 60%)`,
        opacity: 1,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 15
      };
    });

    particles.current = [...particles.current, ...newParticles];

    const loop = () => {
      if (particles.current.length === 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      particles.current.forEach((p) => {
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.opacity -= 0.008;
        p.rotation += p.rotationSpeed;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });
      
      particles.current = particles.current.filter(p => p.opacity > 0);
      rafRef.current = requestAnimationFrame(loop);
    };
    
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [stage]); 

  return <canvas ref={canvasRef} className="confetti-canvas" />;
};

function App() {
  const [stage, setStage] = useState('slideshow');
  const [data, setData] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    fetch('/messages.js')
      .then(res => res.text())
      .then(text => {
        const cleanText = text.trim().replace(/;$/, '');
        const jsonData = new Function(`return ${cleanText}`)();
        if (Array.isArray(jsonData)) setData(jsonData);
      }).catch(err => console.error(err));
  }, []);

  useEffect(() => {
    if (stage !== 'slideshow' || data.length === 0) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % data.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [stage, data.length]);

  const formatPhone = (p) => p ? `+${String(p).slice(0,1)} ${String(p).slice(1,4)} ***${String(p).slice(-4)}` : "";
  const getAvatar = (m) => m?.image?.trim() ? m.image : TELEGRAM_AVATAR_FALLBACK;
  const getMainImg = (m) => m?.attachments?.[0]?.url || PHOTO_FALLBACK;

  return (
    <div className="app-viewport">
      <ConfettiBoom stage={stage} />

      <div className="broadcast-container">
        <div className="admin-nav">
          <button onClick={() => setStage('slideshow')}>Слайды</button>
          <button onClick={() => setStage('one')}>Победитель</button>
          <button onClick={() => setStage('three')}>Топ 3</button>
        </div>

        <AnimatePresence mode="wait">
          {stage === 'slideshow' && (
            <motion.div key="s" className="stage-wrapper" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <div className="content-left">
                <AnimatePresence mode="wait">
                  {data.length > 0 && (
                    <motion.div key={currentSlide} className="slideshow-item-container" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.4 }}>
                      <div className="photo-only-wrapper">
                        <img src={getMainImg(data[currentSlide])} className="full-display-img" alt="img" />
                      </div>
                      <div className="floating-info-bar">
                        <div className="slide-index">#{currentSlide + 1}</div>
                        <img src={getAvatar(data[currentSlide])} className="mini-avatar" alt="av" />
                        <div className="info-text">
                          <span className="author-name">{data[currentSlide].author || 'Аноним'}</span>
                          <span className="phone-num">{formatPhone(data[currentSlide].senderNumber)}</span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="content-right">
                <div className="qr-section">
                  <p className="qr-text">ПРИСЫЛАЙТЕ ФОТО</p>
                  <div className="qr-row">
                    <img src={QR_CODE_URL} className="qr-image" alt="qr" />
                    <img src={QR_CODE_URL2} className="qr-image" alt="qr" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {stage === 'one' && data[0] && (
            <motion.div key="w1" className="winner-overlay" initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 200, damping: 15 }}>
              <h1 className="title-gold">ПОБЕДИТЕЛЬ!</h1>
              <div className="winner-avatar-wrapper"><img src={getAvatar(data[0])} className="winner-avatar-img" alt="w" /></div>
              <div className="winner-phone">{formatPhone(data[0].senderNumber)}</div>
            </motion.div>
          )}

          {stage === 'three' && data.length >= 3 && (
            <motion.div key="w3" className="winners-row-stage" initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <h1 className="title-gold">ТОП 3</h1>
              <div className="winners-flex">
                {data.slice(0, 3).map((m, i) => (
                  <motion.div key={i} className="winner-item" initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.15 + 0.3, type: "spring" }}>
                    <div className="avatar-frame"><img src={getAvatar(m)} className="top3-avatar" alt="w" /></div>
                    <div className="winner-name-label">{(m.author || '???').split(' ')[0]}</div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;