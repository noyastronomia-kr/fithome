// FitHome - Shared JavaScript

document.addEventListener('DOMContentLoaded', () => {
  // Mobile nav toggle
  const toggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (toggle && navLinks) {
    toggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
    });
  }

  // Highlight active nav link
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

  // ---- Filters & search (exercises + meals) ----
  let activeDifficulty = 'all';
  let activeType = 'all';

  function applyExerciseFilters() {
    const searchEl = document.getElementById('exercise-search');
    const query = (searchEl ? searchEl.value : '').trim().toLowerCase();
    const items = document.querySelectorAll('#exercise-library .exercise-item, .exercise-list .exercise-item');
    // Prefer library if present
    const list = document.querySelectorAll('#exercise-library .exercise-item');
    const targets = list.length ? list : document.querySelectorAll('.exercise-item');
    let visible = 0;

    targets.forEach(item => {
      const diff = (item.dataset.difficulty || item.dataset.category || '').toLowerCase();
      const type = (item.dataset.type || item.dataset.category || '').toLowerCase();
      const name = (item.dataset.name || item.textContent || '').toLowerCase();

      const diffOk = activeDifficulty === 'all' || diff.split(/\s+/).includes(activeDifficulty);
      const typeOk = activeType === 'all' || type.split(/\s+/).includes(activeType);
      const searchOk = !query || name.includes(query) || item.textContent.toLowerCase().includes(query);

      if (diffOk && typeOk && searchOk) {
        item.classList.remove('hidden');
        visible++;
      } else {
        item.classList.add('hidden');
      }
    });

    const countEl = document.getElementById('filter-result-count');
    if (countEl) {
      countEl.textContent = visible === 0 ? 'No exercises match your filters.' : `Showing ${visible} exercise${visible === 1 ? '' : 's'}`;
    }
  }

  // Difficulty / type filter buttons on exercises page
  document.querySelectorAll('.filters').forEach(filterGroup => {
    filterGroup.addEventListener('click', (e) => {
      if (!e.target.classList.contains('filter-btn')) return;
      const group = e.target.dataset.group;
      const filter = e.target.dataset.filter;

      // Meals page (legacy single filter via data-category)
      if (!group) {
        filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        document.querySelectorAll('[data-category]').forEach(item => {
          const cats = (item.dataset.category || '').toLowerCase().split(/\s+/);
          if (filter === 'all' || cats.includes(filter.toLowerCase())) {
            item.classList.remove('hidden');
          } else {
            item.classList.add('hidden');
          }
        });
        return;
      }

      // Exercises page dual filters (skip if inline script already handles it)
      if (window.__fithomeExercisePage) return;
      filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      if (group === 'difficulty') activeDifficulty = filter;
      if (group === 'type') activeType = filter;
      applyExerciseFilters();
    });
  });

  const searchInput = document.getElementById('exercise-search');
  if (searchInput) {
    searchInput.addEventListener('input', applyExerciseFilters);
  }
  if (document.getElementById('exercise-library') && !window.__fithomeExercisePage) {
    applyExerciseFilters();
  }

  // Expand / collapse — skip if exercises page already bound inline
  if (!window.__fithomeExercisePage) {
    document.querySelectorAll('.btn-toggle-routine').forEach(btn => {
      btn.addEventListener('click', () => {
        const details = btn.closest('.exercise-item').querySelector('.routine-details');
        if (!details) return;
        const open = details.classList.toggle('open');
        btn.textContent = open ? 'Hide instructions ▲' : 'Show instructions ▼';
      });
    });
  }


  // Favorite buttons (localStorage) — skip on exercises page (handled inline)
  if (!window.__fithomeExercisePage) document.querySelectorAll('.btn-favorite').forEach(btn => {
    const id = btn.dataset.id;
    const type = btn.dataset.type || 'item';
    const favorites = JSON.parse(localStorage.getItem('fithome_favorites') || '[]');
    if (favorites.includes(`${type}:${id}`)) {
      btn.textContent = '★ Saved';
      btn.classList.add('saved');
    }
    btn.addEventListener('click', () => {
      let favs = JSON.parse(localStorage.getItem('fithome_favorites') || '[]');
      const key = `${type}:${id}`;
      if (favs.includes(key)) {
        favs = favs.filter(f => f !== key);
        btn.textContent = '☆ Save';
        btn.classList.remove('saved');
      } else {
        favs.push(key);
        btn.textContent = '★ Saved';
        btn.classList.add('saved');
      }
      localStorage.setItem('fithome_favorites', JSON.stringify(favs));
      updateDashboardStats();
    });
  });

  // Planner checkboxes
  document.querySelectorAll('.day-card input[type="checkbox"]').forEach(cb => {
    const key = `planner_${cb.id}`;
    cb.checked = localStorage.getItem(key) === 'true';
    cb.addEventListener('change', () => {
      localStorage.setItem(key, cb.checked);
      updateDashboardStats();
    });
  });

  updateDashboardStats();
});

function updateDashboardStats() {
  const favs = JSON.parse(localStorage.getItem('fithome_favorites') || '[]');
  let completed = Object.keys(localStorage).filter(k => k.startsWith('planner_') && localStorage.getItem(k) === 'true').length;
  try {
    const plan = JSON.parse(localStorage.getItem('fithome_planner_v2') || '{}');
    completed += (plan.sessions || []).filter(s => s.done).length;
  } catch (e) {}

  const favEl = document.getElementById('stat-favorites');
  const completedEl = document.getElementById('stat-completed');
  if (favEl) favEl.textContent = favs.length;
  if (completedEl) completedEl.textContent = completed;

  // Populate favorites list on dashboard
  const favList = document.getElementById('favorites-list');
  if (favList) {
    favList.innerHTML = '';
    if (favs.length === 0) {
      favList.innerHTML = '<li style="color:var(--text-muted)">No favorites yet. Explore workouts and meals!</li>';
    } else {
      favs.forEach(f => {
        const [type, id] = f.split(':');
        const li = document.createElement('li');
        li.innerHTML = `<span>${type === 'exercise' ? '🏃' : '🥗'} ${id.replace(/-/g, ' ')}</span>
          <button class="btn btn-sm btn-danger" onclick="removeFavorite('${f}')">Remove</button>`;
        favList.appendChild(li);
      });
    }
  }
}

function removeFavorite(key) {
  let favs = JSON.parse(localStorage.getItem('fithome_favorites') || '[]');
  favs = favs.filter(f => f !== key);
  localStorage.setItem('fithome_favorites', JSON.stringify(favs));
  updateDashboardStats();
}

// Admin simple content management (demo)
function addAdminItem() {
  const name = document.getElementById('admin-name')?.value?.trim();
  const category = document.getElementById('admin-category')?.value;
  if (!name) return alert('Please enter a name');
  const table = document.querySelector('#admin-content-table tbody');
  if (!table) return;
  const row = document.createElement('tr');
  row.innerHTML = `
    <td>${name}</td>
    <td>${category}</td>
    <td>${new Date().toLocaleDateString()}</td>
    <td class="admin-actions">
      <button class="btn btn-sm btn-accent" onclick="this.closest('tr').remove()">Delete</button>
    </td>`;
  table.appendChild(row);
  document.getElementById('admin-name').value = '';
  alert('Item added (demo only – not persisted)');
}


// ---- Workout Planner (runs only on planner.html) ----
if (document.getElementById('pl-cal')) {
// FitHome planner – schedule routines and exercises on chosen dates (saved in localStorage)
(function () {
  'use strict';
  var KEY = 'fithome_planner_v2', CUSTOM = 'fithome_custom_routines';
  var LIB = typeof EXERCISE_LIBRARY !== 'undefined' ? EXERCISE_LIBRARY : [];
  var BY = {}; LIB.forEach(function (e) { BY[e.id] = e; });
  var SLOTS = ['Morning', 'Midday', 'Afternoon', 'Evening'];
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  // ---- dates ----
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var parse = function (s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  var addDays = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  var monday = function (d) { return addDays(d, -((d.getDay() + 6) % 7)); };
  var fmt = function (d, o) { return d.toLocaleDateString('en-US', o); };
  var short = function (s) { return fmt(parse(s), { weekday: 'short', month: 'short', day: 'numeric' }); };
  var uid = function () { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); };

  // ---- data ----
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.sessions)) return { sessions: d.sessions, goal: +d.goal || 3 };
    } catch (e) {}
    return { sessions: [], goal: 3 };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }

  var mk = function (id, sets, dur) { return { id: id, name: BY[id] ? BY[id].name : id, sets: sets, duration: dur }; };
  var defDur = function (id) { return /^(flexibility|balance)/.test(id) ? '30 sec' : '10 reps'; };
  var PAGE_ROUTINES_DATA = [["full-body-starter","Full Body Starter Routine","B",[["March in place","30 seconds"],["Arm circles","15 sec each direction"],["Gentle chair squats","6 reps"],["Wall push-ups","8–10 reps"],["Chair squats","10 reps"],["Standing knee raises","8 each leg"],["Glute bridges","10 reps"],["Bird dogs","6 each side"]]],["intermediate-full-body","Intermediate Full Body Circuit","I",[["Push-ups","10–12 reps",3],["Reverse lunges","10 each leg",3],["Mountain climbers","30 seconds",3],["Superman holds","8–10 reps",3]]],["core-cardio-blast","Core & Cardio Blast","I",[["High knees","40 sec",4],["Burpees (step-back option)","40 sec",4],["Bicycle crunches","40 sec",4],["Plank jacks","40 sec",4]]],["morning-mobility","Morning Mobility Flow","B",[["Cat-cow","8 slow reps"],["World’s greatest stretch","4 each side"],["90/90 hip stretch","45 sec each side"],["Thoracic rotations","6 each side"]]],["advanced-strength","Advanced Strength Endurance","A",[["Slow push-ups (3 sec down)","8–10 reps",3],["Bulgarian split squat (rear foot elevated on chair)","8 each leg",3],["Hollow body hold","20–30 seconds",3],["Pike push-ups or elevated feet push-ups","6–8 reps",3]]],["advanced-hiit","Advanced HIIT Finisher","A",[["Burpees","40 sec",6],["Jump squats","40 sec",6],["Mountain climbers","40 sec",6]]],["beginner-cardio-plan","Beginner Cardio Plan","B",[["March in Place","2 minutes"],["Step Touch","1 minute"],["Standing Knee Raises","1 minute"],["Low-Impact Jumping Jacks","1 minute"],["March in Place","2 minutes"],["Slow Walking","2 minutes"],["Standing Leg and Arm Stretches","2 minutes"]]],["intermediate-cardio-plan","Intermediate Cardio Plan","I",[["Marching and Arm Circles","3 minutes"],["Jumping Jacks","45 seconds"],["High Knees","45 seconds"],["Mountain Climbers","30 seconds"],["Skater Steps","45 seconds"],["Slow Walking","2 minutes"],["Full-Body Stretching","3 minutes"]]],["advanced-cardio-plan","Advanced Cardio Plan","A",[["Dynamic Walking and Arm Circles","4 minutes"],["Jumping Jacks","1 minute"],["High Knees","1 minute"],["Mountain Climbers","1 minute"],["Skater Hops","1 minute"],["Burpees","30 seconds"],["Slow Walking","3 minutes"],["Full-Body Stretching","3 minutes"]]],["beginner-strength-plan","Beginner Strength Plan","B",[["Arm Circles and Marching","3 minutes"],["Wall Push-Ups","8 reps"],["Chair Squats","10 reps"],["Glute Bridges","10 reps"],["Standing Calf Raises","10 reps"],["Shoulder Stretch","30 seconds"],["Hamstring Stretch","30 seconds per leg"],["Quadriceps Stretch","30 seconds per leg"]]],["intermediate-strength-plan","Intermediate Strength Plan","I",[["Marching and Dynamic Stretching","4 minutes"],["Standard Push-Ups","8–12 reps"],["Bodyweight Squats","12 reps"],["Reverse Lunges","10 per leg"],["Glute Bridges","15 reps"],["Plank","20–30 seconds"],["Chest and Leg Stretching","4 minutes"]]],["advanced-strength-plan","Advanced Strength Plan","A",[["Dynamic Full-Body Movements","5 minutes"],["Push-Ups","12–15 reps"],["Squats","15 reps"],["Alternating Reverse Lunges","12 per leg"],["Single-Leg Glute Bridges","10 per leg"],["Side Plank","30 seconds per side"],["Full-Body Stretching","5 minutes"]]],["beginner-flexibility-plan","Beginner Flexibility Plan","B",[["Slow Marching","2 minutes"],["Neck Side Stretch","15 seconds per side"],["Shoulder Stretch","20 seconds per side"],["Standing Hamstring Stretch","20 seconds per leg"],["Standing Quadriceps Stretch","20 seconds per leg"],["Child's Pose","30 seconds"],["Deep Breathing","2 minutes"]]],["intermediate-flexibility-plan","Intermediate Flexibility Plan","I",[["Light Marching and Arm Swings","3 minutes"],["Cat-Cow Stretch","30 seconds"],["Downward Dog","30 seconds"],["Standing Forward Fold","30 seconds"],["Butterfly Stretch","30 seconds"],["Low Lunge Stretch","30 seconds per leg"],["Gentle Full-Body Stretching","3 minutes"]]],["advanced-flexibility-plan","Advanced Flexibility Plan","A",[["Light Movement and Dynamic Stretching","5 minutes"],["Deep Lunge Stretch","40 seconds per leg"],["Pigeon Pose","40 seconds per leg"],["Seated Forward Fold","40 seconds"],["Wide-Leg Forward Fold","40 seconds"],["Extended Side Angle Pose","30 seconds per side"],["Relaxing Floor Stretches","5 minutes"]]],["beginner-balance-plan","Beginner Balance Plan","B",[["March in Place","2 minutes"],["Single-Leg Stand (hold support if needed)","15 seconds per leg"],["Heel-to-Toe Walk","30 seconds"],["Standing Knee Raises","10 per leg"],["Standing Side Leg Raises","10 per leg"],["Gentle Leg Stretching","2 minutes"],["Deep Breathing","1 minute"]]],["intermediate-balance-plan","Intermediate Balance Plan","I",[["Marching and Leg Swings","3 minutes"],["Tree Pose","20 seconds per leg"],["Bird Dogs","10 per side"],["Single-Leg Glute Bridge","8 per leg"],["Heel-to-Toe Walking","1 minute"],["Standing Side Leg Raises","12 per leg"],["Standing Leg Stretches","3 minutes"]]],["advanced-balance-plan","Advanced Balance Plan","A",[["Dynamic Walking and Leg Swings","5 minutes"],["Single-Leg Squats (shallow range)","8 per leg"],["Warrior III Pose","20 seconds per leg"],["Single-Leg Deadlift (bodyweight)","10 per leg"],["Skater Steps","12 per side"],["Bird Dogs with Extended Hold","20 seconds per side"],["Gentle Full-Body Stretching","5 minutes"]]],["beginner-core-plan","Beginner Core Plan","B",[["March in Place","2 minutes"],["Dead Bugs","8 per side"],["Bird Dogs","8 per side"],["Glute Bridges","10"],["Modified Plank (knees down)","15 seconds"],["Standing Side Bends","10 per side"],["Child's Pose","30 seconds"],["Cat-Cow Stretch","1 minute"],["Deep Breathing","1 minute"]]],["intermediate-core-plan","Intermediate Core Plan","I",[["Marching and Torso Rotations","3 minutes"],["Standard Plank","20–30 seconds"],["Bicycle Crunches","10 per side"],["Reverse Crunches","10"],["Bird Dogs","12 per side"],["Side Plank (knees or feet)","20 seconds per side"],["Child's Pose","1 minute"],["Cobra Stretch","30 seconds"],["Gentle Torso Stretch","1 minute"]]],["advanced-core-plan","Advanced Core Plan","A",[["Dynamic Full-Body Movements","5 minutes"],["Plank","45 seconds"],["Bicycle Crunches","15 per side"],["Reverse Crunches","15"],["Side Plank","30 seconds per side"],["Mountain Climbers","30 seconds"],["Hollow Body Hold","20 seconds"],["Child's Pose","1 minute"],["Cobra Stretch","30 seconds"],["Gentle Full-Body Stretching","3 minutes"]]],["beginner-cardio-2","Beginner Cardio 2","B",[["Side Steps","2 min"],["Heel Digs","1 min"],["Standing Side Knee Raises","1 min"],["Alternating Toe Taps","1 min"],["Marching in Place","2 min"],["Slow Walking","2 min"],["Calf and Leg Stretch","2 min"]]],["intermediate-cardio-2","Intermediate Cardio 2","I",[["Marching and Arm Swings","3 min"],["Fast Feet","30 sec"],["Alternating Reverse Lunges","45 sec"],["Squat to Calf Raise","45 sec"],["Lateral Skaters (step version)","45 sec"],["Fast Marching","1 min"],["Slow Walking and Stretching","4 min"]]],["advanced-cardio-2","Advanced Cardio 2","A",[["Dynamic Movements","5 min"],["Squat Jumps","30 sec"],["Fast Mountain Climbers","45 sec"],["High Knees","45 sec"],["Jumping Lunges","30 sec"],["Burpees","30 sec"],["Slow Walking","3 min"],["Full-Body Stretching","3 min"]]],["beginner-strength-2","Beginner Strength 2","B",[["Arm Circles and Marching","3 min"],["Wall Sit","15 sec"],["Standing Side Leg Raises","10 per leg"],["Bird Dogs","8 per side"],["Knee Push-Ups","8"],["Standing Calf Raises","12"],["Shoulder Stretch","30 sec per side"],["Hamstring Stretch","30 sec per leg"],["Deep Breathing","1 min"]]],["intermediate-strength-2","Intermediate Strength 2","I",[["Dynamic Stretching","4 min"],["Wall Sit","30 sec"],["Wide-Stance Squats","12"],["Knee Push-Ups","12"],["Donkey Kicks","12 per leg"],["Superman Hold","20 sec"],["Chest Stretch","30 sec"],["Quadriceps Stretch","30 sec per leg"],["Child's Pose","1 min"]]],["advanced-strength-2","Advanced Strength 2","A",[["Dynamic Full-Body Movements","5 min"],["Close-Grip Push-Ups","10"],["Bulgarian Split Squats (bodyweight)","10 per leg"],["Single-Leg Calf Raises","12 per leg"],["Pike Push-Ups","8"],["Single-Leg Glute Bridges","12 per leg"],["Full-Body Stretching","5 min"]]],["beginner-flexibility-2","Beginner Flexibility 2","B",[["Gentle Walking","2 min"],["Wrist Stretch","15 sec per side"],["Overhead Arm Stretch","20 sec"],["Seated Forward Fold","20 sec"],["Butterfly Stretch","20 sec"],["Ankle Circles","15 sec per foot"],["Gentle Neck Stretch","20 sec"],["Deep Breathing","2 min"]]],["intermediate-flexibility-2","Intermediate Flexibility 2","I",[["Gentle Dynamic Stretching","3 min"],["Standing Side Stretch","30 sec per side"],["Figure-Four Stretch","30 sec per leg"],["Kneeling Hip Flexor Stretch","30 sec per leg"],["Thread the Needle","30 sec per side"],["Seated Spinal Twist","30 sec per side"],["Child's Pose","1 min"],["Relaxed Breathing","2 min"]]],["advanced-flexibility-2","Advanced Flexibility 2","A",[["Dynamic Stretching","5 min"],["Lizard Pose","40 sec per side"],["Half Split Stretch","40 sec per leg"],["Frog Stretch","40 sec"],["Extended Side Angle Stretch","40 sec per side"],["Supine Spinal Twist","40 sec per side"],["Gentle Supine Stretching","3 min"],["Deep Breathing","2 min"]]],["beginner-balance-2","Beginner Balance 2","B",[["Gentle Marching","2 min"],["Standing Heel Raises","12 reps"],["Side-to-Side Weight Shifts","30 sec"],["Supported Single-Leg Stand","15 sec per leg"],["Heel-to-Toe Stand","20 sec"],["Standing Knee Lifts","10 per leg"],["Gentle Calf Stretch","30 sec per leg"],["Slow Walking","2 min"]]],["intermediate-balance-2","Intermediate Balance 2","I",[["Marching and Leg Swings","3 min"],["Tree Pose","30 sec per leg"],["Single-Leg Reach","8 per leg"],["Standing Cross-Body Knee Raises","10 per side"],["Warrior II Pose","30 sec per side"],["Tandem Walking","1 min"],["Standing Leg Stretch","3 min"]]],["advanced-balance-2","Advanced Balance 2","A",[["Dynamic Leg Movements","5 min"],["Warrior III Pose","30 sec per leg"],["Single-Leg Squat (shallow)","8 per leg"],["Single-Leg Calf Raise","12 per leg"],["Skater Steps","12 per side"],["Single-Leg Reach with Torso Rotation","8 per leg"],["Gentle Full-Body Stretching","5 min"]]],["beginner-core-2","Beginner Core 2","B",[["Gentle Torso Rotations","2 min"],["Pelvic Tilts","10"],["Bent-Knee Marches","10 per side"],["Heel Slides","10 per side"],["Modified Side Plank","15 sec per side"],["Seated Knee Raises","10"],["Child's Pose","30 sec"],["Cat-Cow Stretch","1 min"],["Deep Breathing","1 min"]]],["intermediate-core-2","Intermediate Core 2","I",[["Marching and Torso Rotations","3 min"],["Plank Shoulder Taps","10 per side"],["Leg Raises (bent knees)","12"],["Russian Twists","12 per side"],["Side Plank","25 sec per side"],["Dead Bugs","12 per side"],["Cobra Stretch","30 sec"],["Child's Pose","1 min"],["Gentle Torso Stretch","1 min"]]],["advanced-core-2","Advanced Core 2","A",[["Dynamic Core Movements","5 min"],["Plank Up-Downs","10"],["V-Ups","10"],["Bicycle Crunches","20 total"],["Side Plank with Hip Lifts","10 per side"],["Hollow Body Hold","30 sec"],["Mountain Climbers","45 sec"],["Child's Pose","1 min"],["Cobra Stretch","30 sec"],["Supine Spinal Twist","30 sec per side"]]],["beginner-cardio-3","Beginner Cardio 3","B",[["Gentle Marching","2 min"],["Side-to-Side Steps","1 min"],["Standing Front Kicks","1 min"],["Alternating Knee Lifts","1 min"],["Heel Touches","1 min"],["Slow Walking","2 min"],["Standing Leg Stretch","2 min"]]],["intermediate-cardio-3","Intermediate Cardio 3","I",[["Marching and Arm Swings","3 min"],["Alternating Front Kicks","45 sec"],["Squat to Side Step","45 sec"],["Fast Marching","1 min"],["Skater Steps","45 sec"],["Standing Knee Drives","45 sec"],["Slow Walking","2 min"],["Full-Body Stretching","3 min"]]],["advanced-cardio-3","Advanced Cardio 3","A",[["Dynamic Movements","5 min"],["Jump Squats","30 sec"],["High Knees","45 sec"],["Lateral Skater Hops","45 sec"],["Mountain Climbers","45 sec"],["Burpees","30 sec"],["Slow Walking","3 min"],["Full-Body Stretching","3 min"]]],["beginner-cardio-4","Beginner Cardio 4","B",[["Arm Circles and Marching","3 min"],["Side Leg Taps","1 min"],["Standing Butt Kicks","1 min"],["Step Back and Reach","1 min"],["Alternating Toe Touches","1 min"],["Slow Walking","2 min"],["Calf Stretch","1 min"]]],["intermediate-cardio-4","Intermediate Cardio 4","I",[["Dynamic Stretching","3 min"],["Alternating Step-Back Lunges","45 sec"],["Lateral Shuffle Steps","45 sec"],["Squat Pulses","30 sec"],["Standing Cross-Body Knee Drives","45 sec"],["Fast Feet","30 sec"],["Slow Walking","2 min"],["Leg Stretching","3 min"]]],["advanced-cardio-4","Advanced Cardio 4","A",[["Dynamic Full-Body Movements","5 min"],["Jumping Jacks","1 min"],["Alternating Jump Lunges","30 sec"],["Squat Jumps","30 sec"],["Fast Mountain Climbers","45 sec"],["High Knees","45 sec"],["Slow Walking","3 min"],["Full-Body Stretching","3 min"]]],["beginner-cardio-5","Beginner Cardio 5","B",[["Gentle Walking","3 min"],["Standing Side Steps","1 min"],["Alternating Heel Raises","1 min"],["Low-Impact Jumping Jacks","1 min"],["Standing Knee Raises","1 min"],["Slow Marching","2 min"],["Gentle Stretching","2 min"]]],["intermediate-cardio-5","Intermediate Cardio 5","I",[["Marching and Arm Swings","3 min"],["Alternating Knee Drives","45 sec"],["Squat to Calf Raise","45 sec"],["Skater Steps","45 sec"],["Jumping Jacks","45 sec"],["Fast Feet","30 sec"],["Slow Walking","2 min"],["Full-Body Stretching","3 min"]]],["advanced-cardio-5","Advanced Cardio 5","A",[["Dynamic Stretching","5 min"],["Burpees","30 sec"],["Jump Squats","30 sec"],["High Knees","45 sec"],["Skater Hops","45 sec"],["Mountain Climbers","45 sec"],["Slow Walking","3 min"],["Full-Body Stretching","3 min"]]],["beginner-strength-3","Beginner Strength 3","B",[["Arm Circles and Marching","3 min"],["Standing Wall Push-Ups","10"],["Half Squats","10"],["Standing Side Leg Raises","10 per leg"],["Glute Bridges","10"],["Shoulder Stretch","30 sec per side"],["Hamstring Stretch","30 sec per leg"]]],["intermediate-strength-3","Intermediate Strength 3","I",[["Dynamic Stretching","4 min"],["Incline Push-Ups (stable surface)","12"],["Sumo Squats","12"],["Reverse Lunges","10 per leg"],["Donkey Kicks","12 per leg"],["Superman Hold","20 sec"],["Chest and Leg Stretches","4 min"]]],["advanced-strength-3","Advanced Strength 3","A",[["Dynamic Movements","5 min"],["Diamond Push-Ups","8"],["Single-Leg Squats (shallow)","8 per leg"],["Walking Lunges","12 per leg"],["Single-Leg Glute Bridges","12 per leg"],["Superman Hold","30 sec"],["Full-Body Stretching","5 min"]]],["beginner-strength-4","Beginner Strength 4","B",[["Gentle Marching","3 min"],["Wall Sit","15 sec"],["Knee Push-Ups","8"],["Standing Calf Raises","12"],["Bird Dogs","8 per side"],["Arm and Leg Stretching","4 min"]]],["intermediate-strength-4","Intermediate Strength 4","I",[["Dynamic Stretching","4 min"],["Standard Push-Ups","8"],["Wide-Stance Squats","12"],["Alternating Side Lunges","10 per leg"],["Glute Bridge Hold","30 sec"],["Plank","25 sec"],["Full-Body Stretching","4 min"]]],["advanced-strength-4","Advanced Strength 4","A",[["Dynamic Full-Body Movements","5 min"],["Decline Push-Ups","8"],["Bulgarian Split Squats","10 per leg"],["Single-Leg Glute Bridges","12 per leg"],["Pike Push-Ups","8"],["Side Plank","30 sec per side"],["Full-Body Stretching","5 min"]]],["beginner-strength-5","Beginner Strength 5","B",[["Arm Swings and Marching","3 min"],["Chair Squats","12"],["Wall Push-Ups","10"],["Standing Knee Raises","10 per leg"],["Glute Bridges","12"],["Gentle Stretching","4 min"]]],["intermediate-strength-5","Intermediate Strength 5","I",[["Dynamic Stretching","4 min"],["Push-Ups","10"],["Squat Pulses","12"],["Reverse Lunges","12 per leg"],["Donkey Kicks","15 per leg"],["Superman Raises","12"],["Full-Body Stretching","4 min"]]],["advanced-strength-5","Advanced Strength 5","A",[["Dynamic Movements","5 min"],["Close-Grip Push-Ups","12"],["Jump-Free Single-Leg Squats","10 per leg"],["Walking Lunges","15 per leg"],["Single-Leg Calf Raises","15 per leg"],["Plank Up-Downs","10"],["Full-Body Stretching","5 min"]]],["beginner-flexibility-3","Beginner Flexibility 3","B",[["Gentle Walking","3 min"],["Shoulder Rolls","20 sec"],["Standing Side Stretch","20 sec per side"],["Seated Hamstring Stretch","20 sec per leg"],["Butterfly Stretch","30 sec"],["Child's Pose","1 min"],["Deep Breathing","2 min"]]],["intermediate-flexibility-3","Intermediate Flexibility 3","I",[["Light Dynamic Stretching","3 min"],["Standing Quadriceps Stretch","30 sec per leg"],["Figure-Four Stretch","30 sec per leg"],["Seated Forward Fold","30 sec"],["Thread the Needle","30 sec per side"],["Low Lunge Stretch","30 sec per leg"],["Child's Pose","2 min"],["Deep Breathing","1 min"]]],["advanced-flexibility-3","Advanced Flexibility 3","A",[["Dynamic Stretching","5 min"],["Half Split Stretch","40 sec per leg"],["Pigeon Pose","40 sec per leg"],["Frog Stretch","40 sec"],["Seated Spinal Twist","40 sec per side"],["Wide-Leg Forward Fold","40 sec"],["Relaxed Floor Stretching","3 min"],["Deep Breathing","2 min"]]],["beginner-flexibility-4","Beginner Flexibility 4","B",[["Gentle Marching","2 min"],["Neck Side Stretch","20 sec per side"],["Wrist Stretch","20 sec per side"],["Ankle Circles","20 sec per foot"],["Standing Hamstring Stretch","20 sec per leg"],["Gentle Shoulder Stretch","1 min"],["Deep Breathing","2 min"]]],["intermediate-flexibility-4","Intermediate Flexibility 4","I",[["Arm Swings and Leg Swings","3 min"],["Cat-Cow Stretch","40 sec"],["Downward Dog","30 sec"],["Kneeling Hip Flexor Stretch","30 sec per leg"],["Butterfly Stretch","40 sec"],["Supine Spinal Twist","30 sec per side"],["Child's Pose","1 min"],["Relaxed Breathing","2 min"]]],["advanced-flexibility-4","Advanced Flexibility 4","A",[["Dynamic Full-Body Stretching","5 min"],["Lizard Pose","40 sec per side"],["Extended Side Angle Pose","40 sec per side"],["Half Split Stretch","40 sec per leg"],["Pigeon Pose","40 sec per leg"],["Seated Forward Fold","45 sec"],["Gentle Floor Stretches","3 min"],["Deep Breathing","2 min"]]],["beginner-flexibility-5","Beginner Flexibility 5","B",[["Slow Walking","2 min"],["Arm Circles","30 sec"],["Standing Side Stretch","20 sec per side"],["Calf Stretch","20 sec per leg"],["Butterfly Stretch","30 sec"],["Seated Relaxation","2 min"],["Deep Breathing","1 min"]]],["intermediate-flexibility-5","Intermediate Flexibility 5","I",[["Gentle Dynamic Movements","3 min"],["Standing Forward Fold","30 sec"],["Figure-Four Stretch","30 sec per leg"],["Cobra Stretch","30 sec"],["Low Lunge Stretch","30 sec per leg"],["Thread the Needle","30 sec per side"],["Child's Pose","1 min"],["Deep Breathing","2 min"]]],["advanced-flexibility-5","Advanced Flexibility 5","A",[["Dynamic Stretching","5 min"],["Pigeon Pose","45 sec per leg"],["Frog Stretch","45 sec"],["Lizard Pose","40 sec per side"],["Wide-Leg Forward Fold","45 sec"],["Supine Spinal Twist","40 sec per side"],["Relaxing Floor Stretches","3 min"],["Deep Breathing","2 min"]]],["beginner-balance-3","Beginner Balance 3","B",[["Marching in Place","2 min"],["Standing Heel-to-Toe Position","20 sec"],["Supported Single-Leg Stand","15 sec per leg"],["Side-to-Side Weight Shifts","10"],["Standing Knee Raises","10 per leg"],["Slow Walking","2 min"],["Calf Stretch","30 sec per leg"]]],["intermediate-balance-3","Intermediate Balance 3","I",[["Gentle Leg Swings","3 min"],["Tree Pose","30 sec per leg"],["Bird Dogs","10 per side"],["Single-Leg Reach","10 per leg"],["Warrior II Pose","30 sec per side"],["Tandem Walking","1 min"],["Gentle Leg Stretching","3 min"]]],["advanced-balance-3","Advanced Balance 3","A",[["Dynamic Leg Movements","5 min"],["Warrior III Pose","30 sec per leg"],["Single-Leg Deadlift","10 per leg"],["Single-Leg Squats","8 per leg"],["Standing Cross-Body Knee Raises","12 per side"],["Skater Steps","12 per side"],["Full-Body Stretching","5 min"]]],["beginner-balance-4","Beginner Balance 4","B",[["Slow Marching","2 min"],["Standing Side Leg Raises","10 per leg"],["Heel Raises","12"],["Supported Knee Lifts","10 per leg"],["Heel-to-Toe Walk","30 sec"],["Calf Stretch","30 sec per leg"],["Gentle Walking","2 min"]]],["intermediate-balance-4","Intermediate Balance 4","I",[["Marching and Arm Swings","3 min"],["Tree Pose","30 sec per leg"],["Standing Side Leg Raises","12 per leg"],["Single-Leg Reach","10 per leg"],["Warrior III Pose","20 sec per leg"],["Tandem Walking","1 min"],["Gentle Stretching","3 min"]]],["advanced-balance-4","Advanced Balance 4","A",[["Dynamic Movements","5 min"],["Single-Leg Deadlift","12 per leg"],["Warrior III Pose","30 sec per leg"],["Single-Leg Calf Raises","15 per leg"],["Single-Leg Squats","8 per leg"],["Standing Torso Rotations on One Leg","8 per leg"],["Full-Body Stretching","5 min"]]],["beginner-balance-5","Beginner Balance 5","B",[["Gentle Walking","2 min"],["Side-to-Side Weight Shifts","10"],["Supported Single-Leg Stand","20 sec per leg"],["Standing Heel Raises","12"],["Standing March with Arm Movement","1 min"],["Gentle Leg Stretching","3 min"]]],["intermediate-balance-5","Intermediate Balance 5","I",[["Leg Swings and Marching","3 min"],["Warrior II Pose","30 sec per side"],["Single-Leg Reach","10 per leg"],["Tandem Walking","1 min"],["Tree Pose","30 sec per leg"],["Bird Dogs","12 per side"],["Full-Body Stretching","3 min"]]],["advanced-balance-5","Advanced Balance 5","A",[["Dynamic Full-Body Movements","5 min"],["Warrior III Pose","40 sec per leg"],["Single-Leg Deadlift","12 per leg"],["Skater Steps","15 per side"],["Single-Leg Squats","10 per leg"],["Single-Leg Reach with Rotation","10 per leg"],["Gentle Stretching","5 min"]]],["beginner-core-3","Beginner Core 3","B",[["Gentle Marching","2 min"],["Pelvic Tilts","12"],["Bent-Knee Marches","10 per side"],["Heel Slides","10 per side"],["Dead Bugs","8 per side"],["Cat-Cow Stretch","1 min"],["Child's Pose","1 min"],["Deep Breathing","1 min"]]],["intermediate-core-3","Intermediate Core 3","I",[["Torso Rotations","3 min"],["Plank Shoulder Taps","10 per side"],["Reverse Crunches","12"],["Bicycle Crunches","12 per side"],["Side Plank","25 sec per side"],["Bird Dogs","12 per side"],["Cobra Stretch","30 sec"],["Child's Pose","1 min"],["Deep Breathing","1 min"]]],["advanced-core-3","Advanced Core 3","A",[["Dynamic Core Movements","5 min"],["V-Ups","10"],["Plank Up-Downs","12"],["Bicycle Crunches","20 total"],["Side Plank with Hip Lifts","10 per side"],["Hollow Body Hold","30 sec"],["Child's Pose","1 min"],["Supine Spinal Twist","30 sec per side"],["Deep Breathing","1 min"]]],["beginner-core-4","Beginner Core 4","B",[["Marching and Torso Rotations","2 min"],["Seated Knee Raises","10"],["Dead Bugs","8 per side"],["Glute Bridges","12"],["Modified Plank","15 sec"],["Cat-Cow Stretch","1 min"],["Child's Pose","1 min"],["Deep Breathing","1 min"]]],["intermediate-core-4","Intermediate Core 4","I",[["Gentle Core Movements","3 min"],["Standard Plank","30 sec"],["Russian Twists","12 per side"],["Leg Raises (bent knees)","12"],["Mountain Climbers","30 sec"],["Reverse Crunches","12"],["Cobra Stretch","30 sec"],["Child's Pose","1 min"],["Gentle Torso Stretch","1 min"]]],["advanced-core-4","Advanced Core 4","A",[["Dynamic Movements","5 min"],["Hollow Body Hold","30 sec"],["V-Ups","12"],["Plank Shoulder Taps","15 per side"],["Reverse Crunches","15"],["Side Plank","40 sec per side"],["Child's Pose","1 min"],["Supine Spinal Twist","30 sec per side"],["Deep Breathing","1 min"]]],["beginner-core-5","Beginner Core 5","B",[["Gentle Walking","2 min"],["Pelvic Tilts","12"],["Standing Side Bends","10 per side"],["Bird Dogs","8 per side"],["Bent-Knee Marches","10 per side"],["Cat-Cow Stretch","1 min"],["Child's Pose","1 min"],["Deep Breathing","1 min"]]],["intermediate-core-5","Intermediate Core 5","I",[["Gentle Torso Rotations","3 min"],["Plank","30 sec"],["Bicycle Crunches","15 per side"],["Reverse Crunches","12"],["Dead Bugs","12 per side"],["Side Plank","30 sec per side"],["Cobra Stretch","30 sec"],["Child's Pose","1 min"],["Deep Breathing","1 min"]]],["advanced-core-5","Advanced Core 5","A",[["Dynamic Core Movements","5 min"],["V-Ups","12"],["Plank Up-Downs","12"],["Hollow Body Hold","35 sec"],["Mountain Climbers","45 sec"],["Side Plank with Hip Lifts","12 per side"],["Child's Pose","1 min"],["Supine Spinal Twist","30 sec per side"],["Gentle Full-Body Stretching","2 min"]]]];
  // All routines from the Routine Library on exercises.html: [id, name, level(B/I/A), [[exercise, amount, sets?], ...]]
  var LV = { B: 'Beginner', I: 'Intermediate', A: 'Advanced' };
  var norm = function (s) { return String(s).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var BYNAME = {}; LIB.forEach(function (e) { BYNAME[norm(e.name)] = e.id; });
  var PAGE = PAGE_ROUTINES_DATA.map(function (r) {
    return { id: 'p-' + r[0], name: r[1], lvl: LV[r[2]], slot: 'Morning',
      items: r[3].map(function (x) { return { id: BYNAME[norm(x[0])] || 'x', name: x[0].replace(/\s*\(.*?\)/g, ''), sets: x[2] || 1, duration: x[1] || '1 round' }; }) };
  });
  var TPL = {
    beginner: [[0, 'p-full-body-starter'], [2, 'p-beginner-core-plan'], [4, 'p-beginner-cardio-plan'], [5, 'p-morning-mobility']],
    intermediate: [[0, 'p-intermediate-full-body'], [1, 'p-core-cardio-blast'], [3, 'p-intermediate-strength-plan'], [4, 'p-intermediate-flexibility-plan'], [5, 'p-intermediate-full-body']]
  };

  // custom routines come from the Exercises page builder
  function routines() {
    var mine = [];
    try {
      mine = (JSON.parse(localStorage.getItem(CUSTOM)) || []).map(function (r) {
        return { id: 'c-' + r.id, name: r.name, custom: true, slot: 'Morning', lvl: r.difficulty ? r.difficulty.charAt(0).toUpperCase() + r.difficulty.slice(1) : '',
          items: (r.exercises || []).map(function (e) { return { id: e.id, name: e.name, sets: +e.sets || 3, duration: e.duration || '10 reps' }; }) };
      });
    } catch (e) {}
    return mine.concat(PAGE);
  }
  function mins(items) {
    var m = 0;
    items.forEach(function (i) {
      var t = String(i.duration || ''), a = t.match(/(\d+)\s*min/i), b = t.match(/(\d+)\s*sec/i), c = t.match(/(\d+)\s*rep/i);
      var per = a ? +a[1] : b ? b[1] / 60 : c ? c[1] * 0.05 : 1.5;
      m += (+i.sets || 1) * (per + 0.5);
    });
    return Math.max(1, Math.round(m));
  }
  var cloneItems = function (items) { return items.map(function (i) { return Object.assign({}, i); }); };
  var find = function (id) { return data.sessions.filter(function (s) { return s.id === id; })[0]; };

  // ---- state ----
  var data = load(), today = iso(new Date());
  var weekStart = monday(new Date()), selected = today, view = 'week';
  var undoSnap = null, toastTimer, dragId = null;
  var ed = { id: null, items: [], tab: 'routines' };
  var dlg = $('#pl-editor'), dtl = $('#pl-detail');

  // ---- render ----
  function card(s) {
    var n = s.items.length;
    return '<article class="pl-card' + (s.done ? ' is-done' : '') + '" draggable="true" data-id="' + s.id + '">' +
      '<button type="button" class="pl-open" data-open="' + s.id + '"><small>' + esc(s.slot) + ' session</small><strong>' + esc(s.title) + '</strong>' +
      '<span class="pl-meta">' + mins(s.items) + ' min · ' + n + ' exercise' + (n === 1 ? '' : 's') + '</span><ul>' +
      s.items.slice(0, 3).map(function (i) { return '<li>' + esc(i.name) + '</li>'; }).join('') +
      (n > 3 ? '<li class="more">+' + (n - 3) + ' more</li>' : '') + '</ul></button>' +
      '<div class="pl-foot"><span class="pl-badge">' + (s.done ? 'Completed' : 'Scheduled') + '</span>' +
      '<button type="button" class="pl-check" data-toggle="' + s.id + '" aria-pressed="' + !!s.done + '" aria-label="' +
      (s.done ? 'Mark as not completed: ' : 'Mark as completed: ') + esc(s.title) + '">✓</button></div></article>';
  }

  function render() {
    var days = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return addDays(weekStart, i); });
    var first = iso(days[0]), last = iso(days[6]);
    var cur = first === iso(monday(new Date()));
    var f = { month: 'short', day: 'numeric' };
    $('#pl-label').textContent = (cur ? 'This week: ' : '') + fmt(days[0], f) + ' – ' + fmt(days[6], { month: 'short', day: 'numeric', year: 'numeric' });
    var week = data.sessions.filter(function (s) { return s.date >= first && s.date <= last; });
    var html = '';
    days.forEach(function (d) {
      var k = iso(d);
      var list = week.filter(function (s) { return s.date === k; })
        .sort(function (a, b) { return SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot); });
      if (view === 'list' && !list.length) return;
      html += '<div class="pl-day' + (k === today ? ' is-today' : '') + (k === selected ? ' is-sel' : '') + '" data-date="' + k + '">' +
        '<button type="button" class="pl-dayhead" data-sel="' + k + '" aria-label="Select ' + fmt(d, { weekday: 'long', month: 'long', day: 'numeric' }) + '">' +
        '<span>' + fmt(d, { weekday: 'short' }) + '</span><b>' + String(d.getDate()).padStart(2, '0') + '</b></button>' +
        '<div class="pl-daybody">' + list.map(card).join('') +
        '<button type="button" class="' + (list.length ? 'pl-addmini' : 'pl-empty') + '" data-add="' + k + '">' +
        (list.length ? '+ Add' : 'Rest day · + Add session') + '</button></div></div>';
    });
    var cal = $('#pl-cal');
    cal.innerHTML = html || '<p class="pl-none">No sessions this week. Use Add session to plan one.</p>';
    cal.classList.toggle('is-list', view === 'list');
    document.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === view); });
    summary(week); side();
  }

  function summary(week) {
    var done = week.filter(function (s) { return s.done; });
    var sum = function (l) { return l.reduce(function (a, s) { return a + mins(s.items); }, 0); };
    var dates = {}; done.forEach(function (s) { dates[s.date] = 1; });
    $('#sum-ring').style.setProperty('--p', week.length ? Math.round(done.length / week.length * 100) : 0);
    $('#sum-count').textContent = done.length + ' / ' + week.length;
    $('#sum-plan').textContent = sum(week) + ' min';
    $('#sum-done').textContent = sum(done) + ' min';
    $('#sum-days').textContent = Object.keys(dates).length;
    $('#goal-val').textContent = data.goal;
    $('#goal-note').textContent = done.length >= data.goal ? 'Weekly goal reached.' : (data.goal - done.length) + ' more completed session' + (data.goal - done.length === 1 ? '' : 's') + ' to reach your goal.';
  }

  function side() {
    var lab = short(selected);
    $('#qa-day').textContent = lab; $('#rt-day').textContent = lab;
    var q = $('#qa-q').value.trim().toLowerCase();
    var res = LIB.filter(function (e) { return !q || e.name.toLowerCase().indexOf(q) > -1; }).slice(0, 6);
    $('#qa-list').innerHTML = res.map(function (e) {
      return '<li><span><b>' + esc(e.name) + '</b><small>' + esc(e.category) + ' · ' + esc(e.difficulty) + '</small></span>' +
        '<button type="button" class="pl-plus" data-qa="' + e.id + '" aria-label="Add ' + esc(e.name) + ' to ' + lab + '">+</button></li>';
    }).join('') || '<li class="pl-muted">No exercises match.</li>';
    var rq = $('#rt-q').value.trim().toLowerCase();
    $('#rt-list').innerHTML = routines().filter(function (r) { return !rq || r.name.toLowerCase().indexOf(rq) > -1; }).map(function (r) { return routineRow(r, 'data-rt="' + r.id + '">Add'); }).join('');
  }
  function routineRow(r, btn) {
    return '<li><span><b>' + esc(r.name) + '</b><small>' + mins(r.items) + ' min · ' + r.items.length + ' exercises' + (r.lvl ? ' · ' + r.lvl : '') + (r.custom ? ' · yours' : '') + '</small></span>' +
      '<button type="button" class="pl-mini" ' + btn + '</button></li>';
  }

  // ---- actions ----
  function snap() { undoSnap = JSON.stringify(data.sessions); }
  function toast(msg, undo) {
    var t = $('#pl-toast');
    t.innerHTML = esc(msg) + (undo ? '<button type="button" data-undo>Undo</button>' : '');
    t.hidden = false; clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 6000);
  }
  function newSession(date, r) {
    return { id: uid(), date: date, slot: r.slot || 'Morning', title: r.name, items: cloneItems(r.items), done: false };
  }
  function fixSel() {
    var a = iso(weekStart), b = iso(addDays(weekStart, 6));
    if (selected < a || selected > b) selected = (today >= a && today <= b) ? today : a;
  }

  // ---- editor ----
  function openEditor(o) {
    o = o || {};
    var s = o.id ? find(o.id) : null;
    ed = { id: s ? s.id : null, items: cloneItems(s ? s.items : (o.items || [])), tab: 'routines' };
    $('#ed-head').textContent = s ? 'Edit session' : 'Add session';
    $('#ed-date').value = s ? s.date : (o.date || selected);
    $('#ed-slot').value = s ? s.slot : (o.slot || 'Morning');
    $('#ed-title').value = s ? s.title : (o.title || '');
    $('#ed-repeat').value = '1'; $('#ed-repeat-row').hidden = !!s;
    $('#ed-del').hidden = !s; $('#ed-err').textContent = '';
    $('#ed-q').value = ''; $('#ed-cat').value = '';
    setTab('routines'); renderSel();
    if (dtl.open) dtl.close();
    if (!dlg.open) dlg.showModal();
    $('#ed-date').focus();
  }
  function setTab(t) {
    ed.tab = t;
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === t); });
    $('#ed-cat').hidden = t !== 'exercises';
    $('#ed-q').placeholder = t === 'exercises' ? 'Search exercises' : 'Search routines';
    renderPick();
  }
  function renderPick() {
    var box = $('#ed-pick');
    if (ed.tab === 'routines') {
      var rq = $('#ed-q').value.trim().toLowerCase();
      box.innerHTML = routines().filter(function (r) { return !rq || r.name.toLowerCase().indexOf(rq) > -1; }).map(function (r) { return routineRow(r, 'data-pr="' + r.id + '">Add all'); }).join('') || '<li class="pl-muted">No routines match.</li>';
      return;
    }
    var q = $('#ed-q').value.trim().toLowerCase(), c = $('#ed-cat').value;
    var res = LIB.filter(function (e) { return (!c || e.category === c) && (!q || e.name.toLowerCase().indexOf(q) > -1); });
    box.innerHTML = res.slice(0, 60).map(function (e) {
      return '<li><span><b>' + esc(e.name) + '</b><small>' + esc(e.category) + ' · ' + esc(e.difficulty) + '</small></span>' +
        '<button type="button" class="pl-mini" data-pe="' + e.id + '" aria-label="Add ' + esc(e.name) + '">Add</button></li>';
    }).join('') + (res.length > 60 ? '<li class="pl-muted">Showing 60 of ' + res.length + '. Narrow your search.</li>' : '') ||
      '<li class="pl-muted">No exercises match.</li>';
  }
  function renderSel() {
    $('#ed-sel').innerHTML = ed.items.length ? ed.items.map(function (it, i) {
      return '<li data-i="' + i + '"><span class="nm">' + esc(it.name) + '</span>' +
        '<label>Sets<select data-f="sets">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<option' + (+it.sets === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
        '<label>Reps or time<input data-f="duration" value="' + esc(it.duration) + '" maxlength="20"></label>' +
        '<span class="mv"><button type="button" data-mv="-1" aria-label="Move up">↑</button><button type="button" data-mv="1" aria-label="Move down">↓</button>' +
        '<button type="button" data-rm="1" aria-label="Remove ' + esc(it.name) + '">✕</button></span></li>';
    }).join('') : '<li class="pl-muted">Nothing yet. Add a routine or exercises from the left.</li>';
    totals();
  }
  function totals() {
    $('#ed-total').textContent = ed.items.length ? 'About ' + mins(ed.items) + ' min · ' + ed.items.length + ' exercise' + (ed.items.length === 1 ? '' : 's') : 'No exercises yet';
  }
  function saveEditor() {
    var err = function (m) { $('#ed-err').textContent = m; };
    var date = $('#ed-date').value;
    if (!date) return err('Pick a date for this session.');
    if (!ed.items.length) return err('Add at least one exercise or routine.');
    var base = {
      slot: $('#ed-slot').value,
      title: $('#ed-title').value.trim() || (ed.items.length === 1 ? ed.items[0].name : 'Custom session'),
      items: ed.items.map(function (i) { return { id: i.id, name: i.name, sets: +i.sets || 1, duration: String(i.duration || '').trim() || '10 reps' }; })
    };
    snap();
    if (ed.id) Object.assign(find(ed.id), base, { date: date });
    else {
      var n = +$('#ed-repeat').value || 1;
      for (var k = 0; k < n; k++) {
        data.sessions.push({ id: uid(), date: iso(addDays(parse(date), 7 * k)), slot: base.slot, title: base.title, items: cloneItems(base.items), done: false });
      }
    }
    save(); dlg.close();
    selected = date; weekStart = monday(parse(date)); render();
    toast((ed.id ? 'Saved ' : 'Scheduled ') + base.title + ' for ' + short(date) + '.', true);
  }

  // ---- details ----
  function openDetail(id) {
    var s = find(id); if (!s) return;
    dtl.dataset.id = id;
    $('#dt-title').textContent = s.title;
    $('#dt-toggle').textContent = s.done ? 'Mark as scheduled' : 'Mark completed';
    $('#dt-body').innerHTML = '<p class="pl-muted">' + fmt(parse(s.date), { weekday: 'long', month: 'long', day: 'numeric' }) + ' · ' + esc(s.slot) + ' · about ' + mins(s.items) + ' min</p><ul class="dt-list">' +
      s.items.map(function (i) {
        var ex = BY[i.id];
        return '<li><details><summary><b>' + esc(i.name) + '</b><span>' + (+i.sets || 1) + ' × ' + esc(i.duration) + '</span></summary>' +
          (ex ? '<ol>' + ex.instructions.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' : '<p class="pl-muted">No instructions available.</p>') + '</details></li>';
      }).join('') + '</ul>';
    dtl.showModal();
  }
  function removeSession(id) {
    var s = find(id); if (!s) return;
    snap(); data.sessions = data.sessions.filter(function (x) { return x.id !== id; });
    save(); render(); toast('Deleted ' + s.title + '.', true);
  }

  // ---- events ----
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var d = b.dataset, li;
    if (d.nav) { weekStart = addDays(weekStart, 7 * +d.nav); fixSel(); render(); }
    else if (d.today !== undefined) { weekStart = monday(new Date()); selected = today; render(); }
    else if (d.view) { view = d.view; render(); }
    else if (d.goal) { data.goal = Math.min(14, Math.max(1, data.goal + +d.goal)); save(); render(); }
    else if (d.sel) { selected = d.sel; render(); }
    else if (d.add) openEditor({ date: d.add === 'sel' ? selected : d.add });
    else if (d.open) openDetail(d.open);
    else if (d.toggle) { var s = find(d.toggle); s.done = !s.done; save(); render(); }
    else if (d.qa) openEditor({ date: selected, items: [mk(d.qa, 3, defDur(d.qa))] });
    else if (d.rt) {
      var r = routines().filter(function (x) { return x.id === d.rt; })[0]; if (!r) return;
      snap(); data.sessions.push(newSession(selected, r)); save(); render(); toast('Added ' + r.name + ' to ' + short(selected) + '.', true);
    }
    else if (d.tpl) {
      snap();
      TPL[d.tpl].forEach(function (p) {
        var r = PAGE.filter(function (x) { return x.id === p[1]; })[0];
        data.sessions.push(newSession(iso(addDays(weekStart, p[0])), r));
      });
      save(); render(); toast('Added the ' + d.tpl + ' week.', true);
    }
    else if (d.undo !== undefined) { if (undoSnap) { data.sessions = JSON.parse(undoSnap); undoSnap = null; save(); render(); } $('#pl-toast').hidden = true; }
    // editor
    else if (d.tab) setTab(d.tab);
    else if (d.pr) {
      var rt = routines().filter(function (x) { return x.id === d.pr; })[0]; if (!rt) return;
      ed.items = ed.items.concat(cloneItems(rt.items));
      if (!$('#ed-title').value.trim()) $('#ed-title').value = rt.name;
      renderSel();
    }
    else if (d.pe) { ed.items.push(mk(d.pe, 3, defDur(d.pe))); renderSel(); var l = $('#ed-sel'); l.scrollTop = l.scrollHeight; }
    else if (d.mv && (li = b.closest('li'))) {
      var i = +li.dataset.i, j = i + +d.mv;
      if (j >= 0 && j < ed.items.length) { var t = ed.items[i]; ed.items[i] = ed.items[j]; ed.items[j] = t; renderSel(); }
    }
    else if (d.rm && (li = b.closest('li'))) { ed.items.splice(+li.dataset.i, 1); renderSel(); }
    else if (d.act === 'save') saveEditor();
    else if (d.act === 'del') { dlg.close(); removeSession(ed.id); }
    else if (d.act === 'close') { var dd = b.closest('dialog'); if (dd) dd.close(); }
    // details
    else if (d.dt) {
      var id = dtl.dataset.id, ss = find(id); if (!ss) return;
      if (d.dt === 'toggle') { ss.done = !ss.done; save(); dtl.close(); render(); }
      else if (d.dt === 'edit') openEditor({ id: id });
      else if (d.dt === 'dup') openEditor({ date: ss.date, slot: ss.slot, title: ss.title + ' (copy)', items: ss.items });
      else if (d.dt === 'del') { dtl.close(); removeSession(id); }
    }
  });

  [dlg, dtl].forEach(function (x) { x.addEventListener('click', function (e) { if (e.target === x) x.close(); }); });
  $('#qa-q').addEventListener('input', side);
  $('#rt-q').addEventListener('input', side);
  $('#ed-q').addEventListener('input', renderPick);
  $('#ed-cat').addEventListener('change', renderPick);
  $('#ed-sel').addEventListener('input', function (e) {
    var f = e.target.dataset.f, li = e.target.closest('li'); if (!f || !li) return;
    ed.items[+li.dataset.i][f] = f === 'sets' ? +e.target.value : e.target.value;
    totals();
  });

  // drag a session card to another day (week view)
  var dayOf = function (e) { return e.target.closest ? e.target.closest('.pl-day') : null; };
  document.addEventListener('dragstart', function (e) {
    var c = e.target.closest && e.target.closest('.pl-card');
    if (c) { dragId = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); }
  });
  document.addEventListener('dragover', function (e) { var d = dayOf(e); if (d && dragId) { e.preventDefault(); d.classList.add('is-over'); } });
  document.addEventListener('dragleave', function (e) { var d = dayOf(e); if (d && !d.contains(e.relatedTarget)) d.classList.remove('is-over'); });
  document.addEventListener('drop', function (e) {
    var d = dayOf(e); if (!d || !dragId) return;
    e.preventDefault();
    var s = find(dragId); dragId = null;
    if (s && s.date !== d.dataset.date) { snap(); s.date = d.dataset.date; save(); render(); toast('Moved ' + s.title + ' to ' + short(s.date) + '.', true); }
    else render();
  });
  document.addEventListener('dragend', function () {
    dragId = null;
    document.querySelectorAll('.is-over').forEach(function (n) { n.classList.remove('is-over'); });
  });

  // ---- init ----
  var cats = {}; LIB.forEach(function (e) { cats[e.category] = 1; });
  $('#ed-cat').innerHTML += Object.keys(cats).map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
  render();
})();

}


// Show a gradient + emoji instead of a broken image if a photo file is missing
document.querySelectorAll('.media img').forEach(function (img) {
  var mark = function () { var m = img.closest('.media'); if (m) m.classList.add('no-img'); };
  if (img.complete && img.naturalWidth === 0) mark(); else img.addEventListener('error', mark);
});
