@@META@@
{"lang":"en","profile":"general","packs":["auto"],"logo":"none"}
@@TITLE@@
Physics 101 — Simple Harmonic Motion
@@THEME_OVERRIDE@@
.card-box {
  background: var(--bg-card);
  padding: 0.65em 0.95em;
  border-radius: var(--radius);
  border: 1px solid var(--border-color);
  margin-bottom: 0.5em;
}
.card-accent {
  background: var(--bg-card);
  padding: 0.65em 0.95em;
  border-radius: var(--radius);
  border-left: 4px solid var(--accent);
  margin-bottom: 0.5em;
}
.reveal .columns {
  flex-wrap: wrap;
}
.reveal .column,
.reveal .column-50 {
  min-width: 0;
  flex: 1 1 340px;
}
.reveal .katex-display {
  font-size: 0.88em;
  overflow-x: auto;
  max-width: 100%;
  margin: 0.35em 0;
}
.svg-diagram {
  width: 100%;
  max-width: 480px;
  height: auto;
  display: block;
  margin: 0.25em auto;
}
@@SLIDES@@
<section class="slide-center">
  <p class="fg-accent" style="font-weight:600;letter-spacing:0.06em;">PHYSICS 101 &bull; CLASSICAL MECHANICS</p>
  <h1>Simple Harmonic Motion (SHM)</h1>
  <p class="subtitle">Restoring Forces, Sinusoidal Oscillations &amp; Energy Exchange</p>
  <p class="hint">Arrows navigate &bull; M Menu &bull; B Chalkboard &bull; C Pen &bull; S Speaker Notes &bull; R Reveal Quiz</p>
  <aside class="notes">Welcome students to the Simple Harmonic Motion module. Ask what pendulums, guitar strings, and quartz watch crystals have in common: a linear restoring force proportional to displacement.</aside>
</section>

<section>
  <h2>Learning Objectives</h2>
  <div class="justify-list" style="max-width:980px;margin:0 auto;">
    <p class="fragment fade-up"><strong class="fg-accent">By the end of this lecture, you will be able to:</strong></p>
    <ul>
      <li class="fragment fade-up"><strong>Define</strong> the linear restoring force condition \(F = -kx\) that produces simple harmonic motion.</li>
      <li class="fragment fade-up"><strong>Interpret</strong> amplitude \(A\), angular frequency \(\omega\), and phase constant \(\varphi\) in \(x(t) = A\cos(\omega t + \varphi)\).</li>
      <li class="fragment fade-up"><strong>Calculate</strong> angular frequency \(\omega\) and oscillation period \(T\) for any ideal spring-mass system.</li>
      <li class="fragment fade-up"><strong>Analyze</strong> velocity and acceleration phase relationships at equilibrium and turning points.</li>
    </ul>
  </div>
  <aside class="notes">Review the four outcomes from conceptual definition to quantitative calculation and kinematic analysis. Note that we will verify the formulas with two interactive class checks.</aside>
</section>

<section>
  <h2>Core Equation &amp; Spring-Mass Model</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <p><strong class="fg-accent">Position Equation:</strong> \(x(t) = A\cos(\omega t + \varphi)\)</p>
      </div>
      <div class="card-box fragment fade-up">
        $$\omega = \sqrt{\frac{k}{m}} \quad , \quad T = \frac{2\pi}{\omega}$$
      </div>
      <ul>
        <li class="fragment fade-up"><strong>\(A\):</strong> maximum displacement (amplitude) from equilibrium \(x = 0\).</li>
        <li class="fragment fade-up"><strong>\(\omega\):</strong> angular frequency (rad/s), independent of amplitude \(A\).</li>
        <li class="fragment fade-up"><strong>\(F = -kx\):</strong> restoring force always points back toward equilibrium.</li>
      </ul>
    </div>
    <div class="column-50">
      <div class="card-box">
        <svg class="svg-diagram" viewBox="0 0 460 220" role="img" aria-label="Spring-mass oscillator diagram showing fixed wall, helical spring k, block of mass m, restoring force vector F, and equilibrium mark x equals 0">
          <!-- Fixed wall -->
          <rect x="20" y="34" width="16" height="122" rx="3" fill="var(--border-color)" stroke="var(--text-secondary)" stroke-width="2" />
          <line x1="20" y1="50" x2="36" y2="38" stroke="var(--text-secondary)" stroke-width="1.5" />
          <line x1="20" y1="74" x2="36" y2="62" stroke="var(--text-secondary)" stroke-width="1.5" />
          <line x1="20" y1="98" x2="36" y2="86" stroke="var(--text-secondary)" stroke-width="1.5" />
          <line x1="20" y1="122" x2="36" y2="110" stroke="var(--text-secondary)" stroke-width="1.5" />
          <line x1="20" y1="146" x2="36" y2="134" stroke="var(--text-secondary)" stroke-width="1.5" />
          <!-- Frictionless floor -->
          <line x1="20" y1="156" x2="436" y2="156" stroke="var(--text-secondary)" stroke-width="2.5" />
          <!-- Equilibrium dashed axis -->
          <line x1="230" y1="24" x2="230" y2="178" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 5" />
          <text x="230" y="198" text-anchor="middle" fill="var(--accent)" font-size="16" font-weight="700">x = 0</text>
          <!-- Helical spring -->
          <polyline points="36,112 72,112 84,88 104,136 124,88 144,136 164,88 184,136 204,88 224,136 244,88 258,112 284,112"
                    fill="none" stroke="var(--accent)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" />
          <text x="155" y="72" text-anchor="middle" fill="var(--text-primary)" font-size="16" font-weight="600">spring k</text>
          <!-- Oscillating mass block -->
          <rect x="284" y="76" width="84" height="78" rx="8" fill="var(--bg-primary)" stroke="var(--accent)" stroke-width="3" />
          <text x="326" y="122" text-anchor="middle" fill="var(--text-primary)" font-size="22" font-weight="700">m</text>
          <!-- Displacement x arrow (right) -->
          <line x1="230" y1="44" x2="318" y2="44" stroke="var(--text-primary)" stroke-width="2.5" />
          <polygon points="326,44 314,38 314,50" fill="var(--text-primary)" />
          <text x="278" y="34" text-anchor="middle" fill="var(--text-primary)" font-size="15" font-weight="600">x &gt; 0</text>
          <!-- Restoring force F arrow (left) -->
          <line x1="280" y1="176" x2="238" y2="176" stroke="var(--accent2)" stroke-width="3" />
          <polygon points="230,176 242,170 242,182" fill="var(--accent2)" />
          <text x="348" y="182" text-anchor="middle" fill="var(--accent2)" font-size="16" font-weight="700">F = -kx</text>
        </svg>
        <p class="hint" style="text-align:center;">Horizontal spring-mass oscillator displaced to \(x &gt; 0\).</p>
      </div>
    </div>
  </div>
  <aside class="notes">Point out that when x is positive to the right, the restoring force F = -kx points left toward equilibrium. Emphasize that doubling amplitude A does NOT change the period T for an ideal linear spring.</aside>
</section>

<section>
  <h2>Interactive Wave Explorer — \(x(t) = A\cos(\omega t)\)</h2>
  <div data-widget="parametric-plot" data-config='{
    "title": "Simple Harmonic Motion: Position &amp; Scaled Velocity",
    "xRange": [0, 6.5],
    "yRange": [-2.5, 2.5],
    "xLabel": "t (s)",
    "yLabel": "x (m)",
    "params": [
      {"name": "A", "label": "Amplitude (A)", "min": 0.5, "max": 2.0, "step": 0.25, "value": 1.5, "unit": "m"},
      {"name": "w", "label": "Angular freq (ω)", "min": 1.0, "max": 4.0, "step": 0.5, "value": 2.0, "unit": "rad/s"}
    ],
    "curves": [
      {"expr": "A * cos(w * x)", "label": "x(t) = A cos(ωt)", "color": "accent"},
      {"expr": "-A * sin(w * x)", "label": "v(t)/ω = -A sin(ωt)", "color": "accent2"}
    ],
    "markers": [
      {"xExpr": "2*pi/w", "yExpr": "A", "label": "T", "color": "signal1"}
    ],
    "readout": [
      {"label": "Period T (s)", "expr": "2*pi/w", "decimals": 2},
      {"label": "v_max (m/s)", "expr": "A*w", "decimals": 2},
      {"label": "a_max (m/s²)", "expr": "A*w^2", "decimals": 2}
    ]
  }'></div>
  <aside class="notes">Invite students to vary amplitude A and angular frequency ω. Highlight that increasing A scales vertical height without changing period T = 2π/ω, whereas increasing ω compresses the oscillation period horizontally and raises peak velocity and acceleration.</aside>
</section>

<section class="slide-center">
  <h2>Class Discussion — Group Picker</h2>
  <div class="card-accent" style="max-width:860px;text-align:left;">
    <p><strong class="fg-accent">Think-Pair-Share Prompt:</strong> If we quadruple the attached mass \(m \to 4m\) while keeping stiffness \(k\) unchanged, how does the period \(T\) change, and why?</p>
  </div>
  <div data-widget="random-picker" data-config='{"items": ["Group Alpha", "Group Beta", "Group Gamma", "Group Delta"], "label": "Select a discussion group"}'></div>
  <aside class="notes">Give groups 60 seconds to discuss, then spin the picker to call one group. Expected answer: since T is proportional to sqrt(m/k), quadrupling mass doubles the period T.</aside>
</section>

<section>
  <h2>Practice Calculation — Oscillation Period</h2>
  <div data-widget="quiz" data-config='{
    "type": "fill",
    "question": "A block of mass \\(m = 1.0\\text{ kg}\\) oscillates on a frictionless spring of stiffness \\(k = 16\\text{ N/m}\\). Calculate the oscillation period \\(T\\) in seconds (use \\(\\pi \\approx 3.1416\\)):",
    "correct": "1.57",
    "answers": ["1.57", "1.571", "1.57 s"],
    "tolerance": 0.05,
    "placeholder": "Enter period in seconds (e.g. 1.57)",
    "verify": {"kind": "formula", "expr": "2*pi*sqrt(m/k)", "vars": {"m": 1, "k": 16}, "tolerance": 0.02},
    "explanation": "First compute angular frequency \\(\\omega = \\sqrt{k/m} = \\sqrt{16/1.0} = 4\\text{ rad/s}\\). Then \\(T = 2\\pi/\\omega = 2\\pi/4 \\approx 1.57\\text{ s}\\)."
  }'></div>
  <aside class="notes">Allow students 90 seconds to compute T. Numeric tolerance of 0.05 accepts reasonable rounding such as 1.57 or 1.6 while flagging common mistakes like entering angular frequency (4) or frequency (0.64).</aside>
</section>

<section>
  <h2>Concept Check — Kinematics at Turning Points</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "At maximum positive displacement \\(x = +A\\), what are the instantaneous velocity \\(v\\) and acceleration \\(a\\) of the oscillating mass?",
    "options": [
      "\\(v = 0\\) and \\(a = -\\omega^2 A\\) (directed toward equilibrium)",
      "\\(v = \\omega A\\) and \\(a = 0\\)",
      "\\(v = 0\\) and \\(a = 0\\)",
      "\\(v = -\\omega A\\) and \\(a = +\\omega^2 A\\)"
    ],
    "correct": 0,
    "explanation": "At the turning point \\(x = +A\\), the mass momentarily stops (\\(v = 0\\)) while the restoring force \\(F = -kA\\) produces maximum inward acceleration \\(a = -\\omega^2 A\\)."
  }'></div>
  <aside class="notes">Address the classic misconception that zero velocity implies zero acceleration. Use Chalkboard (key B) to sketch x(t), v(t), and a(t) curves stacked vertically if needed.</aside>
</section>

<section>
  <h2>Concept Check — Period &amp; Amplitude</h2>
  <div data-widget="quiz" data-config='{
    "type": "tf",
    "question": "For an ideal linear spring-mass oscillator, doubling the oscillation amplitude \\(A\\) doubles the period \\(T\\).",
    "correct": false,
    "explanation": "False. Because \\(T = 2\\pi\\sqrt{m/k}\\), the period of ideal simple harmonic motion depends only on mass \\(m\\) and stiffness \\(k\\), not on amplitude \\(A\\)."
  }'></div>
  <aside class="notes">Reinforce isochronism: a larger amplitude means greater restoring force and higher peak speed, which exactly compensates for the longer travel distance.</aside>
</section>

<section>
  <h2>Summary &amp; Key Takeaways</h2>
  <div class="columns">
    <div class="column-50">
      <h3 class="fg-accent">Core Formulas</h3>
      <div class="card-box fragment fade-up">
        <p><strong>Position:</strong> \(x(t) = A\cos(\omega t + \varphi)\)</p>
        <p><strong>Velocity:</strong> \(v(t) = -\omega A\sin(\omega t + \varphi)\)</p>
        <p><strong>Acceleration:</strong> \(a(t) = -\omega^2 x(t)\)</p>
      </div>
    </div>
    <div class="column-50">
      <h3 class="fg-accent">Review &amp; Next Lecture</h3>
      <ul>
        <li class="fragment fade-up">Period \(T = 2\pi\sqrt{m/k}\) depends on inertia and stiffness, not amplitude.</li>
        <li class="fragment fade-up">Total mechanical energy \(E = \tfrac{1}{2}kA^2\) stays constant without damping.</li>
        <li class="fragment fade-up"><strong>Next session:</strong> Simple Pendulum, Damped Oscillations &amp; Resonance.</li>
      </ul>
    </div>
  </div>
  <aside class="notes">Wrap up by connecting spring-mass SHM to total mechanical energy conservation, and preview damped and driven oscillations for the next class.</aside>
</section>
