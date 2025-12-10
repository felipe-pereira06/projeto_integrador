import { Player } from './player.js';
import { InputHandler } from './input.js';
import { Background } from './background.js';
import { FlyingEnemy, ClimbingEnemy, GroundEnemy } from './enemies.js';
import { UI } from './UI.js';

window.addEventListener('load', () => {
    const canvas = document.getElementById('canvas1');
    const ctx = canvas.getContext('2d');
    canvas.width = 900;
    canvas.height = 500;

    //referências elementos do menu
    const menuScreen = document.getElementById('game-menu');
    const menuTitle = document.getElementById('menu-title');
    const diffButtons = document.querySelectorAll('.diff-btn');
    const restartBtn = document.getElementById('restart-btn');
    const buttonGroup = document.querySelector('.button-group');
    
    //elementos pause
    const pauseBtn = document.getElementById('pause-btn');
    const pauseOverlay = document.getElementById('pause-overlay');

    class Game {
        constructor(width, height) {
            this.width = width;
            this.height = height;
            this.groundMargin = 80;
            this.speed = 0;
            this.maxSpeed = 4;
            
            //--- Variáveis de Controle ---
            this.difficultyMultiplier = 1; 
            this.isRunning = false;        
            this.isPaused = false;         

            this.background = new Background(this);
            this.player = new Player(this);
            this.input = new InputHandler(this);
            this.UI = new UI(this);

            this.enemies = [];
            this.particles = [];
            this.collisions = [];

            this.enemyTimer = 0;
            this.enemyInterval = 1000;

            this.maxParticles = 200;
            this.debug = false;
            this.score = 0;
            this.time = 0;
            
            //tempo max para jogo(60000 milissegundos)
            this.maxTime = 60000; 
            
            this.gameOver = false;
            this.gameWin = false; 
            this.lives = 5;

            this.player.currentState = this.player.states[0];
            this.player.currentState.enter();

            //audio
            this.audio = {
                boom: document.getElementById('boom_sfx'),
                started: false,
                start() {
                    if (this.started || !this.boom) return;
                    this.started = true;
                    this.boom.play().then(() => {
                        this.boom.pause();
                        this.boom.currentTime = 0;
                    }).catch(() => {});
                },
                playBoom() {
                    if (!this.boom) return;
                    const sfx = this.boom.cloneNode();
                    sfx.volume = 0.9;
                    sfx.play().catch(() => {});
                }
            };
        }

        update(deltaTime) {
            //jogo não estiver rodando ou pausado = não atualiza a lógica
            if (!this.isRunning || this.isPaused) return;

            this.time += deltaTime;
            
            //lógica vitória: se o tempo atingir ou passar o limite
            if (this.time >= this.maxTime) this.gameWin = true; 

            this.background.update();
            this.player.update(this.input.keys, deltaTime);

            // inimigos com dificuldade
            if (this.enemyTimer > (this.enemyInterval / this.difficultyMultiplier)) {
                this.addEnemy();
                this.enemyTimer = 0;
            } else 
                {
                this.enemyTimer += deltaTime;
            }
            this.enemies.forEach(e => e.update(deltaTime));
            this.particles.forEach(p => p.update(deltaTime));
            this.collisions.forEach(c => c.update(deltaTime));

            if (this.particles.length > this.maxParticles) {
                this.particles.length = this.maxParticles;
            }

            this.enemies = this.enemies.filter(e => !e.markedForDeletion);
            this.particles = this.particles.filter(p => !p.markedForDeletion);
            this.collisions = this.collisions.filter(c => !c.markedForDeletion);

            //perde se as vidas chegarem a 0
            if (this.lives <= 0 && !this.gameWin) this.gameOver = true;
        }

        draw(context) {
            this.background.draw(context);
            this.player.draw(context);
            this.enemies.forEach(e => e.draw(context));
            this.particles.forEach(p => p.draw(context));
            this.collisions.forEach(c => c.draw(context));
            this.UI.draw(context);
        }

        addEnemy() {
            if (this.speed > 0 && Math.random() < 0.5) this.enemies.push(new GroundEnemy(this));
            else if (this.speed > 0) this.enemies.push(new ClimbingEnemy(this));
            this.enemies.push(new FlyingEnemy(this));
        }

        //MÉTODOS CONTROLE
        //alterna estado do pause
        togglePause() {
            if (!this.isRunning || this.gameOver || this.gameWin) return;
            this.isPaused = !this.isPaused;
            pauseOverlay.style.display = this.isPaused ? 'flex' : 'none';
            
            //alternar texto botão pause 
            pauseBtn.innerText = this.isPaused ? 'VOLTAR (P)' : 'PAUSAR (P)';
        }

        //iniciar com dificuldade selecionada
        startGame(difficulty) {
            this.difficultyMultiplier = difficulty;
            this.maxSpeed = 4 * this.difficultyMultiplier; 
            this.speed = this.maxSpeed;
            this.isRunning = true;
            this.isPaused = false; 
            this.gameOver = false;
            this.gameWin = false; 
            
            //reset statu s e visual menu
            this.score = 0;
            this.lives = 5;
            this.time = 0;
            this.enemies = [];
            this.particles = [];
            this.collisions = [];
            menuTitle.classList.remove('win'); 
            
            //reset posições player + fundo
            this.player.restartPlayer(); 
            this.background.x = 0; 
            
            //ALTERAÇÃO CHAVE 1
            menuScreen.style.display = 'none';
            canvas.style.display = 'block'; // <<< Mostra o canvas do jogo
            pauseBtn.style.display = 'block';
            pauseOverlay.style.display = 'none';
            pauseBtn.innerText = 'PAUSE (P)';
        }

        //chamado quando o jogo acaba(perde
        triggerGameOver() {
            this.isRunning = false;
            this.isPaused = false;
            
            //configuraçao modo "VOCÊ PERDEU"
            menuTitle.innerText = "VOCÊ PERDEU";
            menuTitle.style.color = "red";
            menuTitle.classList.remove('win'); 
            
            //ALTERAÇÃO CHAVE 2
            buttonGroup.style.display = 'none'; 
            restartBtn.style.display = 'block';
            menuScreen.style.display = 'flex';
            canvas.style.display = 'none'; // <<< Esconde o canvas
            pauseBtn.style.display = 'none'; 
        }

        //jogador atinge 60s
        triggerWin() {
            this.isRunning = false;
            this.isPaused = false;
            
            //configuracao  modo "VITÓRIA"
            menuTitle.innerText = "VITÓRIA! VOCÊ SOBREVIVEU!";
            menuTitle.style.color = "#4CAF50"; 
            menuTitle.classList.add('win'); 

            // ALTERAÇÃO CHAVE 3
            buttonGroup.style.display = 'none'; 
            restartBtn.style.display = 'block';
            menuScreen.style.display = 'flex';
            canvas.style.display = 'none'; // <<< Esconde o canvas
            pauseBtn.style.display = 'none'; 
        }
        
        // reseta menu estado inicial
        resetMenu() {
            // ALTERAÇÃO CHAVE 4
            menuTitle.innerText = "RUNNER WOLF";
            menuTitle.style.color = "#ffcc00";
            menuTitle.classList.remove('win'); 
            buttonGroup.style.display = 'flex';
            restartBtn.style.display = 'none';
            menuScreen.style.display = 'flex';
            canvas.style.display = 'none'; // <<< Esconde o canvas
            pauseBtn.style.display = 'none';
        }
    }


    const game = new Game(canvas.width, canvas.height);
    // --- adiciona função de reset ao Player dinamicamente ---
    game.player.restartPlayer = function() {
        this.x = 0;
        this.y = this.game.height - this.height - this.game.groundMargin;
        this.currentState = this.states[0]; 
        this.currentState.enter();
        this.vy = 0;
    };

    let lastTime = 0;
    function animate(timeStamp) {
        const deltaTime = timeStamp - lastTime;
        lastTime = timeStamp;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        game.update(deltaTime);
        game.draw(ctx);
        
        // 1 verifica condição de VITÓRIA
        if (game.gameWin && game.isRunning) {
            game.triggerWin();
        } 
        // 2 verifica se perdeu
        else if (game.gameOver && game.isRunning) {
            game.triggerGameOver();
        }
        requestAnimationFrame(animate);
    }
    animate(0);

    // EVENTOS DE CLIQUE (CONTROLES DO MENU/PAUSE)
    //botoes dificuldade
    diffButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const speed = parseFloat(e.target.getAttribute('data-speed'));
            if (game.audio && !game.audio.started) game.audio.start();
            game.startGame(speed);
        });
    });
//
    //BOTOES IMPORANTES
    //RESET
    restartBtn.addEventListener('click', () => {
        game.resetMenu();
    });
    
    //PAUSA
    pauseBtn.addEventListener('click', () => {
        game.togglePause();
    });
//

    game.input.togglePause = () => game.togglePause();
    
});