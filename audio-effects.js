// ================== PLAYLO ARCADE AUDIO ENGINE ==================
// Lightweight, zero-dependency Web Audio API synthesizer for instant sound effects

class PlayloAudio {
    constructor() {
        this.ctx = null;
        this.muted = localStorage.getItem('playlo_muted') === 'true';
        this.initAudio();
    }

    initAudio() {
        // AudioContext will initialize on first user interaction to comply with browser autoplay policies
        const init = () => {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                }
            }
            window.removeEventListener('click', init);
            window.removeEventListener('keydown', init);
        };
        window.addEventListener('click', init);
        window.addEventListener('keydown', init);
    }

    toggleMute() {
        this.muted = !this.muted;
        localStorage.setItem('playlo_muted', this.muted);
        this.updateMuteButtons();
        if (!this.muted) {
            this.playPop(800);
        }
        return this.muted;
    }

    updateMuteButtons() {
        const buttons = document.querySelectorAll('.sound-toggle-btn');
        buttons.forEach(btn => {
            btn.innerHTML = this.muted ? '🔇' : '🔊';
            btn.title = this.muted ? 'Unmute Sound' : 'Mute Sound';
        });
    }

    playTone(freq, type, duration, startTimeOffset = 0, gainLevel = 0.15) {
        if (this.muted || !this.ctx) return;

        try {
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime + startTimeOffset);

            gain.gain.setValueAtTime(gainLevel, this.ctx.currentTime + startTimeOffset);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + startTimeOffset + duration);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(this.ctx.currentTime + startTimeOffset);
            osc.stop(this.ctx.currentTime + startTimeOffset + duration);
        } catch (e) {
            console.warn('Playlo Audio Error:', e);
        }
    }

    // Card flip / button pop sound
    playPop(freq = 550) {
        this.playTone(freq, 'sine', 0.08, 0, 0.12);
    }

    // Match success chime (happy major chord arpeggio)
    playMatch() {
        this.playTone(523.25, 'triangle', 0.25, 0, 0.18);      // C5
        this.playTone(659.25, 'triangle', 0.25, 0.08, 0.18);   // E5
        this.playTone(783.99, 'triangle', 0.35, 0.16, 0.2);    // G5
        this.playTone(1046.50, 'sine', 0.45, 0.24, 0.22);      // C6
    }

    // Mismatch / Wrong pair sound (soft low buzz)
    playMismatch() {
        this.playTone(220, 'sawtooth', 0.18, 0, 0.1);
        this.playTone(185, 'sawtooth', 0.25, 0.1, 0.12);
    }

    // Victory fanfare (arcade win celebration)
    playVictory() {
        const notes = [
            { f: 523.25, d: 0.15, t: 0 },       // C5
            { f: 659.25, d: 0.15, t: 0.15 },    // E5
            { f: 783.99, d: 0.15, t: 0.30 },    // G5
            { f: 1046.50, d: 0.40, t: 0.45 },   // C6
            { f: 783.99, d: 0.15, t: 0.85 },    // G5
            { f: 1046.50, d: 0.60, t: 1.00 }    // C6
        ];
        notes.forEach(note => {
            this.playTone(note.f, 'triangle', note.d, note.t, 0.2);
        });
    }

    // Button click tactile beep
    playClick() {
        this.playTone(660, 'sine', 0.05, 0, 0.1);
    }
}

// Global instance
window.playloAudio = new PlayloAudio();

// Initialize sound buttons on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    window.playloAudio.updateMuteButtons();
    
    document.body.addEventListener('click', (e) => {
        if (e.target.closest('.sound-toggle-btn')) {
            window.playloAudio.toggleMute();
        } else if (e.target.closest('.btn') || e.target.closest('.nav-item')) {
            window.playloAudio.playClick();
        }
    });
});
