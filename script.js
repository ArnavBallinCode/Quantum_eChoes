// Game state and configuration
class QuantumEchoMaze {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.initializeGameState();
        this.bindEvents();
        this.updateUI();
    }

    initializeGameState() {
        this.size = 15; // Default maze size
        this.cellSize = 0;
        this.maze = [];
        this.player = { x: 1, y: 1 };
        this.startPos = { x: 1, y: 1 };
        this.forwardPath = [];
        this.currentMove = 0;
        this.maxMoves = 20;
        this.phase = 'ready'; // 'ready', 'forward', 'backward', 'complete'
        this.perturbationProb = 0.1;
        this.perturbations = new Set();
        this.fidelity = 0;
        this.matchingSteps = 0;
        this.gameActive = false;
        this.backwardStep = 0;
    }

    bindEvents() {
        // Control bindings
        document.getElementById('startGame').addEventListener('click', () => this.startTutorial());
        document.getElementById('restartGame').addEventListener('click', () => this.restartGame());

        // Education toggle
        document.getElementById('toggleEducation').addEventListener('click', () => this.toggleEducationDetail());

        // Tutorial controls
        document.getElementById('tutorialNext').addEventListener('click', () => this.nextTutorialStep());
        document.getElementById('tutorialPrev').addEventListener('click', () => this.prevTutorialStep());
        document.getElementById('tutorialSkip').addEventListener('click', () => this.skipTutorial());

        // Settings bindings
        document.getElementById('mazeSize').addEventListener('change', (e) => {
            this.size = parseInt(e.target.value);
        });

        document.getElementById('perturbationProb').addEventListener('input', (e) => {
            this.perturbationProb = parseInt(e.target.value) / 100;
            document.getElementById('perturbationValue').textContent = e.target.value + '%';
        });

        document.getElementById('maxMoves').addEventListener('input', (e) => {
            this.maxMoves = parseInt(e.target.value);
            document.getElementById('maxMovesDisplay').textContent = this.maxMoves;
        });

        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
    }

    toggleEducationDetail() {
        const quantumIntro = document.getElementById('quantumIntro');
        const quickSummary = document.getElementById('quickSummary');
        const toggleButton = document.getElementById('toggleEducation');

        if (quantumIntro.style.display === 'none') {
            quantumIntro.style.display = 'block';
            quickSummary.style.display = 'none';
            toggleButton.textContent = '📖 Show Quick Summary';
            toggleButton.style.background = 'linear-gradient(45deg, #ff5722, #ff9800)';
        } else {
            quantumIntro.style.display = 'none';
            quickSummary.style.display = 'block';
            toggleButton.textContent = '📚 Show Detailed Quantum Physics Explanation';
            toggleButton.style.background = 'linear-gradient(45deg, #673ab7, #9c27b0)';
        }
    }

    generateMaze() {
        // Initialize maze with walls
        this.maze = Array(this.size).fill().map(() => Array(this.size).fill(1));

        // Simple maze generation - create paths
        for (let y = 1; y < this.size - 1; y += 2) {
            for (let x = 1; x < this.size - 1; x += 2) {
                this.maze[y][x] = 0; // Create room

                // Randomly create passages
                if (x < this.size - 2 && Math.random() > 0.3) {
                    this.maze[y][x + 1] = 0; // Right passage
                }
                if (y < this.size - 2 && Math.random() > 0.3) {
                    this.maze[y + 1][x] = 0; // Down passage
                }
            }
        }

        // Ensure start position is clear
        this.maze[1][1] = 0;

        // Create some additional random paths for more interesting gameplay
        for (let i = 0; i < this.size * 2; i++) {
            const x = 1 + Math.floor(Math.random() * (this.size - 2));
            const y = 1 + Math.floor(Math.random() * (this.size - 2));
            if (this.maze[y] && this.maze[y][x] !== undefined) {
                this.maze[y][x] = 0;
            }
        }
    }

    startNewGame() {
        this.initializeGameState();
        this.size = parseInt(document.getElementById('mazeSize').value);
        this.maxMoves = parseInt(document.getElementById('maxMoves').value);
        this.perturbationProb = parseInt(document.getElementById('perturbationProb').value) / 100;

        this.generateMaze();
        this.calculateCellSize();
        this.player = { ...this.startPos };
        this.phase = 'forward';
        this.gameActive = true;
        this.perturbations.clear();

        document.getElementById('startGame').disabled = true;
        document.getElementById('restartGame').disabled = false;
        document.getElementById('resultsPanel').style.display = 'none';

        this.updateUI();
        this.render();
    }

    restartGame() {
        this.startNewGame();
    }

    calculateCellSize() {
        const canvasSize = Math.min(this.canvas.width, this.canvas.height);
        this.cellSize = Math.floor(canvasSize / this.size);
    }

    handleKeyPress(e) {
        if (!this.gameActive || this.phase === 'complete') return;

        let newX = this.player.x;
        let newY = this.player.y;

        switch (e.key) {
            case 'ArrowUp':
                newY--;
                break;
            case 'ArrowDown':
                newY++;
                break;
            case 'ArrowLeft':
                newX--;
                break;
            case 'ArrowRight':
                newX++;
                break;
            default:
                return;
        }

        e.preventDefault();

        if (this.phase === 'forward') {
            this.handleForwardMove(newX, newY);
        } else if (this.phase === 'backward') {
            this.handleBackwardMove(newX, newY);
        }
    }

    handleForwardMove(newX, newY) {
        if (this.isValidMove(newX, newY) && this.currentMove < this.maxMoves) {
            this.forwardPath.push({ x: this.player.x, y: this.player.y });
            this.player.x = newX;
            this.player.y = newY;
            this.currentMove++;

            if (this.currentMove >= this.maxMoves) {
                this.startBackwardPhase();
            }

            this.updateUI();
            this.render();
        }
    }

    handleBackwardMove(newX, newY) {
        // Check if this move would cause perturbation blocking
        const perturbationKey = `${newX},${newY}`;
        const isBlocked = this.perturbations.has(perturbationKey) && Math.random() < 0.1;

        if (!this.isValidMove(newX, newY) || isBlocked) {
            // Invalid move or blocked by perturbation
            this.updateUI();
            this.render();
            return;
        }

        const expectedStep = this.forwardPath[this.forwardPath.length - 1 - this.backwardStep];

        if (expectedStep && newX === expectedStep.x && newY === expectedStep.y) {
            // Correct step
            this.matchingSteps++;
        }

        this.player.x = newX;
        this.player.y = newY;
        this.backwardStep++;

        // Check if we've completed the backward journey
        if (this.backwardStep >= this.forwardPath.length) {
            this.completeGame();
        }

        this.updateUI();
        this.render();
    }

    startBackwardPhase() {
        this.phase = 'backward';
        this.backwardStep = 0;
        this.matchingSteps = 0;
        this.applyPerturbations();
        this.updateUI();
        this.render();
    }

    applyPerturbations() {
        // Apply random perturbations to the maze
        this.perturbations.clear();

        const numPerturbations = Math.floor(this.size * this.size * this.perturbationProb);

        for (let i = 0; i < numPerturbations; i++) {
            const x = Math.floor(Math.random() * this.size);
            const y = Math.floor(Math.random() * this.size);

            // Don't perturb the start position or current player position
            if ((x === this.startPos.x && y === this.startPos.y) ||
                (x === this.player.x && y === this.player.y)) {
                continue;
            }

            const perturbationType = Math.random();
            if (perturbationType < 0.5) {
                // Add obstacle
                this.maze[y][x] = 1;
            } else if (perturbationType < 0.8) {
                // Remove wall (if it was a wall)
                this.maze[y][x] = 0;
            }

            // Mark as perturbed for visual indication
            this.perturbations.add(`${x},${y}`);
        }
    }

    isValidMove(x, y) {
        return x >= 0 && x < this.size &&
            y >= 0 && y < this.size &&
            this.maze[y][x] === 0;
    }

    completeGame() {
        this.phase = 'complete';
        this.gameActive = false;
        this.fidelity = this.matchingSteps / this.forwardPath.length;

        document.getElementById('startGame').disabled = false;
        document.getElementById('restartGame').disabled = true;

        this.showResults();
        this.updateUI();
    }

    showResults() {
        const resultsPanel = document.getElementById('resultsPanel');
        const finalFidelity = document.getElementById('finalFidelity');
        const fidelityFill = document.getElementById('fidelityFill');
        const educationalMessage = document.getElementById('educationalMessage');

        finalFidelity.textContent = this.fidelity.toFixed(3);
        fidelityFill.style.width = (this.fidelity * 100) + '%';

        let message = "This models the Loschmidt echo: in quantum systems, perfect reversal fails under small perturbations. ";

        if (this.fidelity >= 0.9) {
            message += "Excellent! Your high fidelity shows minimal decoherence - like a well-isolated quantum system.";
        } else if (this.fidelity >= 0.7) {
            message += "Good! Some perturbations affected your path, demonstrating how environmental noise impacts quantum reversal.";
        } else if (this.fidelity >= 0.5) {
            message += "The perturbations significantly impacted your return journey, showing how quickly quantum information can be lost.";
        } else {
            message += "Strong decoherence! This demonstrates why quantum error correction is crucial in quantum computing.";
        }

        educationalMessage.innerHTML = `<p>${message}</p>`;
        resultsPanel.style.display = 'block';
    }

    updateUI() {
        // Update phase indicator
        const phaseElement = document.getElementById('currentPhase');
        const phaseClasses = ['phase-forward', 'phase-backward', 'phase-complete'];
        phaseClasses.forEach(cls => phaseElement.classList.remove(cls));

        switch (this.phase) {
            case 'ready':
                phaseElement.textContent = 'Ready';
                break;
            case 'forward':
                phaseElement.textContent = 'Forward Evolution';
                phaseElement.classList.add('phase-forward');
                break;
            case 'backward':
                phaseElement.textContent = 'Time Reversal';
                phaseElement.classList.add('phase-backward');
                break;
            case 'complete':
                phaseElement.textContent = 'Complete';
                phaseElement.classList.add('phase-complete');
                break;
        }

        // Update move counter
        document.getElementById('moveCount').textContent = this.currentMove;
        document.getElementById('maxMovesDisplay').textContent = this.maxMoves;

        // Update fidelity
        if (this.phase === 'backward' || this.phase === 'complete') {
            const currentFidelity = this.backwardStep > 0 ? this.matchingSteps / this.backwardStep : 0;
            document.getElementById('fidelityScore').textContent = currentFidelity.toFixed(3);
        } else {
            document.getElementById('fidelityScore').textContent = '--';
        }

        // Update instructions
        const instructions = document.getElementById('gameInstructions');
        switch (this.phase) {
            case 'ready':
                instructions.textContent = 'Press "Start New Game" to begin your quantum journey!';
                break;
            case 'forward':
                instructions.textContent = `Navigate the maze using arrow keys. Make ${this.maxMoves - this.currentMove} more moves to complete forward evolution.`;
                break;
            case 'backward':
                instructions.textContent = 'Time reversal phase! Retrace your exact path back to the start. Red tiles show perturbations that may block your way.';
                break;
            case 'complete':
                instructions.textContent = 'Quantum echo complete! Check your fidelity score below.';
                break;
        }
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (!this.maze.length) return;

        // Draw maze
        for (let y = 0; y < this.size; y++) {
            for (let x = 0; x < this.size; x++) {
                const pixelX = x * this.cellSize;
                const pixelY = y * this.cellSize;

                if (this.maze[y][x] === 1) {
                    // Wall
                    this.ctx.fillStyle = '#424242';
                    this.ctx.fillRect(pixelX, pixelY, this.cellSize, this.cellSize);
                } else {
                    // Floor
                    this.ctx.fillStyle = '#1a1a2e';
                    this.ctx.fillRect(pixelX, pixelY, this.cellSize, this.cellSize);
                }

                // Draw perturbations in backward phase
                if (this.phase === 'backward' || this.phase === 'complete') {
                    const perturbationKey = `${x},${y}`;
                    if (this.perturbations.has(perturbationKey)) {
                        this.ctx.fillStyle = 'rgba(244, 67, 54, 0.7)';
                        this.ctx.fillRect(pixelX + 2, pixelY + 2, this.cellSize - 4, this.cellSize - 4);
                    }
                }
            }
        }

        // Draw forward path
        if (this.phase === 'backward' || this.phase === 'complete') {
            this.ctx.fillStyle = 'rgba(129, 199, 132, 0.6)';
            for (const pos of this.forwardPath) {
                this.ctx.fillRect(
                    pos.x * this.cellSize + 4,
                    pos.y * this.cellSize + 4,
                    this.cellSize - 8,
                    this.cellSize - 8
                );
            }
        }

        // Draw start position target
        if (this.phase === 'backward' || this.phase === 'complete') {
            this.ctx.fillStyle = '#ffc107';
            this.ctx.beginPath();
            this.ctx.arc(
                this.startPos.x * this.cellSize + this.cellSize / 2,
                this.startPos.y * this.cellSize + this.cellSize / 2,
                this.cellSize / 3,
                0,
                2 * Math.PI
            );
            this.ctx.fill();

            // Add glow effect
            this.ctx.shadowColor = '#ffc107';
            this.ctx.shadowBlur = 10;
            this.ctx.fill();
            this.ctx.shadowBlur = 0;
        }

        // Draw player
        this.ctx.fillStyle = '#2196f3';
        this.ctx.beginPath();
        this.ctx.arc(
            this.player.x * this.cellSize + this.cellSize / 2,
            this.player.y * this.cellSize + this.cellSize / 2,
            this.cellSize / 2.5,
            0,
            2 * Math.PI
        );
        this.ctx.fill();

        // Add player glow effect
        this.ctx.shadowColor = '#2196f3';
        this.ctx.shadowBlur = 15;
        this.ctx.fill();
        this.ctx.shadowBlur = 0;

        // Draw grid lines
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        for (let i = 0; i <= this.size; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.cellSize, 0);
            this.ctx.lineTo(i * this.cellSize, this.size * this.cellSize);
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.cellSize);
            this.ctx.lineTo(this.size * this.cellSize, i * this.cellSize);
            this.ctx.stroke();
        }
    }

    // Tutorial System
    startTutorial() {
        this.currentTutorialStep = 0;
        this.tutorialSteps = this.getTutorialSteps();
        this.showTutorial();
    }

    getTutorialSteps() {
        return [
            {
                title: "🌌 Welcome to Quantum Mechanics!",
                content: `
                    <div class="tutorial-visual">
                        <div class="tutorial-icon">⚛️</div>
                    </div>
                    <h4>What is Quantum Mechanics?</h4>
                    <p>Quantum mechanics is the physics of the very small - atoms, electrons, and photons. Unlike our everyday world, quantum particles behave in strange ways:</p>
                    <ul>
                        <li><strong>Superposition:</strong> Can be in multiple states at once</li>
                        <li><strong>Uncertainty:</strong> Properties can't be precisely determined</li>
                        <li><strong>Wave-Particle Duality:</strong> Matter acts like both waves and particles</li>
                    </ul>
                    <div class="tutorial-highlight">
                        <strong>In this game:</strong> You'll experience quantum time reversal!
                    </div>
                `
            },
            {
                title: "⏰ Quantum Time Evolution",
                content: `
                    <div class="tutorial-visual">
                        <div class="tutorial-icon">🔄</div>
                    </div>
                    <h4>The Schrödinger Equation</h4>
                    <p>Quantum systems evolve according to the Schrödinger equation:</p>
                    <div class="tutorial-equation">
                        iℏ ∂ψ/∂t = Ĥψ
                    </div>
                    <p>Where:</p>
                    <ul>
                        <li><strong>ψ</strong> = quantum state (wavefunction)</li>
                        <li><strong>Ĥ</strong> = Hamiltonian (energy operator)</li>
                        <li><strong>ℏ</strong> = Planck's constant</li>
                    </ul>
                    <div class="tutorial-highlight">
                        <strong>Key insight:</strong> This equation is reversible in time!
                    </div>
                `
            },
            {
                title: "🔄 The Loschmidt Echo",
                content: `
                    <div class="tutorial-visual">
                        <div class="tutorial-icon">🌊</div>
                    </div>
                    <h4>What is the Loschmidt Echo?</h4>
                    <p>The Loschmidt Echo measures how well a quantum system can return to its original state after time reversal:</p>
                    <ol>
                        <li><strong>Forward Evolution:</strong> System evolves forward in time</li>
                        <li><strong>Time Reversal:</strong> Reverse the Hamiltonian and evolve backward</li>
                        <li><strong>Measure Fidelity:</strong> How close are we to the original state?</li>
                    </ol>
                    <div class="tutorial-equation">
                        Fidelity = |⟨ψ₀|ψ(2t)⟩|²
                    </div>
                    <div class="tutorial-highlight">
                        <strong>Perfect reversal would give fidelity = 1.0</strong>
                    </div>
                `
            },
            {
                title: "🌪️ Perturbations & Decoherence",
                content: `
                    <div class="tutorial-visual">
                        <div class="tutorial-icon">💥</div>
                    </div>
                    <h4>Why Perfect Reversal Fails</h4>
                    <p>In reality, small perturbations prevent perfect time reversal:</p>
                    <ul>
                        <li><strong>Environmental Noise:</strong> Random fluctuations</li>
                        <li><strong>Measurement Errors:</strong> Imperfect control</li>
                        <li><strong>Decoherence:</strong> Loss of quantum information</li>
                        <li><strong>Chaos:</strong> Sensitivity to initial conditions</li>
                    </ul>
                    <div class="tutorial-equation">
                        Actual Fidelity = e^(-t/τ)
                    </div>
                    <p>Where τ is the decoherence time.</p>
                    <div class="tutorial-highlight">
                        <strong>Result:</strong> Fidelity decreases exponentially with time!
                    </div>
                `
            },
            {
                title: "🎮 Game Objective",
                content: `
                    <div class="tutorial-visual">
                        <div class="tutorial-icon">🎯</div>
                    </div>
                    <h4>Your Mission</h4>
                    <p>You'll simulate the Loschmidt Echo through maze navigation:</p>
                    <ol>
                        <li><strong>Forward Phase:</strong> Navigate maze for N moves (quantum evolution)</li>
                        <li><strong>Backward Phase:</strong> Retrace exact path while perturbations interfere</li>
                        <li><strong>Scoring:</strong> Achieve maximum fidelity by reaching the start point</li>
                    </ol>
                    <div class="tutorial-equation">
                        Game Fidelity = (Matching Steps) / (Total Steps)
                    </div>
                    <div class="tutorial-highlight">
                        <strong>Challenge:</strong> Can you achieve perfect fidelity despite perturbations?
                    </div>
                `
            },
            {
                title: "🎨 Visual Guide",
                content: `
                    <h4>Understanding the Game Elements</h4>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 25px; height: 25px; background: #2196f3; border-radius: 50%; box-shadow: 0 0 10px rgba(33, 150, 243, 0.5);"></div>
                            <span><strong>You:</strong> The quantum system</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 25px; height: 25px; background: #424242;"></div>
                            <span><strong>Walls:</strong> System boundaries</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 25px; height: 25px; background: rgba(129, 199, 132, 0.6);"></div>
                            <span><strong>Green Path:</strong> Your forward journey</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 25px; height: 25px; background: #f44336; box-shadow: 0 0 10px rgba(244, 67, 54, 0.5);"></div>
                            <span><strong>Red Tiles:</strong> Perturbations</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 25px; height: 25px; background: #ffc107; border-radius: 50%; box-shadow: 0 0 10px rgba(255, 193, 7, 0.5);"></div>
                            <span><strong>Yellow Target:</strong> Original state</span>
                        </div>
                    </div>
                `
            },
            {
                title: "🕹️ Game Controls",
                content: `
                    <div class="tutorial-visual">
                        <div class="tutorial-icon">⌨️</div>
                    </div>
                    <h4>How to Play</h4>
                    <p><strong>Movement:</strong> Use arrow keys to navigate</p>
                    <ul>
                        <li>↑ ↓ ← → Arrow keys to move</li>
                        <li>Can't move through walls</li>
                        <li>Red perturbation tiles may block your path</li>
                    </ul>
                    <p><strong>Game Phases:</strong></p>
                    <ol>
                        <li><strong>Forward Evolution:</strong> Explore the maze freely</li>
                        <li><strong>Time Reversal:</strong> Follow your exact path backward</li>
                    </ol>
                    <div class="tutorial-highlight">
                        <strong>Strategy:</strong> Remember your path - you'll need to retrace it exactly!
                    </div>
                `
            },
            {
                title: "🏆 Scoring & Learning",
                content: `
                    <div class="tutorial-visual">
                        <div class="tutorial-icon">📊</div>
                    </div>
                    <h4>Understanding Your Results</h4>
                    <p><strong>Fidelity Scoring:</strong></p>
                    <ul>
                        <li><strong>1.0 (Perfect):</strong> No decoherence - ideal quantum system</li>
                        <li><strong>0.8-0.9:</strong> Minor perturbations - good isolation</li>
                        <li><strong>0.5-0.7:</strong> Moderate decoherence - environmental noise</li>
                        <li><strong>< 0.5:</strong> Strong decoherence - need error correction!</li>
                    </ul>
                    <div class="tutorial-highlight">
                        <strong>Real-world connection:</strong> This is why quantum computers need sophisticated error correction systems!
                    </div>
                    <p>Ready to experience quantum time reversal? Let's start your quantum journey!</p>
                `
            }
        ];
    }

    showTutorial() {
        const overlay = document.getElementById('tutorialOverlay');
        overlay.style.display = 'flex';
        this.updateTutorialContent();
    }

    updateTutorialContent() {
        const step = this.tutorialSteps[this.currentTutorialStep];
        document.getElementById('tutorialTitle').textContent = step.title;
        document.getElementById('tutorialContent').innerHTML = step.content;
        document.getElementById('tutorialStep').textContent = this.currentTutorialStep + 1;
        document.getElementById('tutorialTotal').textContent = this.tutorialSteps.length;

        // Update button states
        const prevBtn = document.getElementById('tutorialPrev');
        const nextBtn = document.getElementById('tutorialNext');

        prevBtn.disabled = this.currentTutorialStep === 0;

        if (this.currentTutorialStep === this.tutorialSteps.length - 1) {
            nextBtn.textContent = 'Start Game! 🚀';
        } else {
            nextBtn.textContent = 'Next →';
        }
    }

    nextTutorialStep() {
        if (this.currentTutorialStep < this.tutorialSteps.length - 1) {
            this.currentTutorialStep++;
            this.updateTutorialContent();
        } else {
            this.completeTutorial();
        }
    }

    prevTutorialStep() {
        if (this.currentTutorialStep > 0) {
            this.currentTutorialStep--;
            this.updateTutorialContent();
        }
    }

    skipTutorial() {
        this.completeTutorial();
    }

    completeTutorial() {
        document.getElementById('tutorialOverlay').style.display = 'none';
        this.startNewGame();
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.game = new QuantumEchoMaze();
});
