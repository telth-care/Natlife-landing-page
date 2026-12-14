import { useEffect, useState } from 'react';

const reel = Array.from({ length: 40 }, (_, index) => index % 10);
const amounts = [7000, 8000, 9000, 10000];

export default function RollingAmount() {
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const value = amounts[step];
  const formatted = new Intl.NumberFormat('en-US').format(value);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    setStarted(true);
    if (motionPreference.matches) {
      setStep(amounts.length - 1);
      return undefined;
    }
    const interval = window.setInterval(() => setStep(current => (current + 1) % amounts.length), 3600);
    return () => window.clearInterval(interval);
  }, []);

  const digitCharacters = [...formatted].filter(character => /\d/.test(character));
  let digitIndex = 0;
  return <span className="rolling-amount" role="img" aria-label={formatted}>
    <span className="rolling-amount-visual" aria-hidden="true">
      {[...formatted].map((character, index) => {
        if (!/\d/.test(character)) return <span className="rolling-separator" key={`separator-${index}`}>{character}</span>;
        const place = digitCharacters.length - 1 - digitIndex;
        const finalDigit = Number(character);
        const stopAt = place === 3 ? (step === 3 ? 10 : finalDigit) : place === 4 ? (step === 3 ? 1 : 0) : finalDigit;
        digitIndex++;
        return <span className="rolling-digit" data-started={started} style={{ '--roll-stop': `translateY(-${stopAt}em)` }} key={`digit-place-${place}`}>
          <span className="rolling-reel">{reel.map((digit, reelIndex) => <span key={reelIndex}>{digit}</span>)}</span>
        </span>;
      })}
    </span>
  </span>;
}
