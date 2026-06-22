import React, { useRef, useEffect, useState } from 'react';

const COLORS = ['#38bdf8', '#a78bfa', '#f472b6', '#34d399', '#fbbf24'];

class Particle {
  constructor(name, value, scope) {
    this.name = name;
    this.value = value;
    this.scope = scope;
    
    // Position
    this.x = window.innerWidth * 0.75 / 2; // Approx center of visualizer half
    this.y = window.innerHeight / 2;
    this.tx = this.x + (Math.random() - 0.5) * 200;
    this.ty = this.y + (Math.random() - 0.5) * 200;
    
    // Size & Style
    this.baseRadius = 20;
    this.radius = 0; // starts at 0 for spawn animation
    this.targetRadius = this.calculateRadius(value);
    this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    
    // Animation flags
    this.flash = 0;
  }

  calculateRadius(val) {
    // Keep it between 15 and 50
    return Math.max(15, Math.min(50, 15 + Math.abs(val) * 2));
  }

  updateValue(newVal) {
    this.value = newVal;
    this.targetRadius = this.calculateRadius(newVal);
    this.flash = 1.0; // trigger a flash effect
  }

  update() {
    // Move towards target
    this.x += (this.tx - this.x) * 0.05;
    this.y += (this.ty - this.y) * 0.05;
    
    // Add some random drift
    if (Math.random() < 0.02) {
      this.tx += (Math.random() - 0.5) * 50;
      this.ty += (Math.random() - 0.5) * 50;
    }
    
    // Size interpolation
    this.radius += (this.targetRadius - this.radius) * 0.1;
    
    // Flash decay
    if (this.flash > 0) {
      this.flash -= 0.05;
    }
  }

  draw(ctx) {
    // Draw glow
    ctx.shadowBlur = 15 + this.flash * 20;
    ctx.shadowColor = this.color;
    
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + this.flash * 10, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    
    ctx.shadowBlur = 0;
    
    // Draw text (Variable name and value)
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.name}: ${this.value}`, this.x, this.y);
  }
}

export default function Visualizer({ currentStepData }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef({}); // Store particles by name

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationId;

    // Resize canvas
    const resize = () => {
      if (canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
      }
    };
    window.addEventListener('resize', resize);
    resize();

    // Render loop
    const render = () => {
      // Clear with dark aesthetic background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw active scope node (background circle)
      const currentScope = currentStepData?.scope || 'global';
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 250, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.5)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw Scope Name
      ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.font = '24px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Scope: ${currentScope}`, canvas.width / 2, canvas.height / 2 - 210);

      // Sync particles with current step data
      if (currentStepData && currentStepData.vars) {
        const vars = currentStepData.vars;
        
        // Add or update
        for (const [key, value] of Object.entries(vars)) {
          if (!particlesRef.current[key]) {
            particlesRef.current[key] = new Particle(key, value, currentStepData.scope);
          } else {
            if (particlesRef.current[key].value !== value) {
              particlesRef.current[key].updateValue(value);
            }
          }
        }
        
        // Remove particles that no longer exist in current scope state
        for (const key of Object.keys(particlesRef.current)) {
          if (vars[key] === undefined) {
             delete particlesRef.current[key];
          }
        }
      }

      // Update and draw particles
      Object.values(particlesRef.current).forEach(p => {
        p.update();
        p.draw(ctx);
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, [currentStepData]);

  return (
    <div className="visualizer-container">
      <canvas ref={canvasRef} />
    </div>
  );
}
