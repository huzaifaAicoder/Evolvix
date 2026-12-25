(() => {
  'use strict';

  const topicsByCategory = {
    'Programming & DSA': ['Programming Fundamentals', 'C Programming', 'Python', 'Data Structures', 'Algorithms', 'Problem Solving', 'Debugging', 'Competitive Programming'],
    'Web Development': ['HTML & CSS', 'JavaScript', 'Frontend Development', 'Backend Development', 'APIs', 'Databases', 'Responsive Design', 'Deployment'],
    'AI & Machine Learning': ['Python for AI', 'Machine Learning', 'Deep Learning', 'Generative AI', 'Natural Language Processing', 'Computer Vision', 'Model Evaluation', 'AI Projects'],
    'Cybersecurity': ['Networking', 'Linux', 'Web Security', 'Ethical Hacking Theory', 'Cryptography', 'Security Labs', 'Threat Modelling', 'Digital Forensics'],
    'Mathematics': ['Algebra', 'Calculus', 'Geometry', 'Statistics', 'Probability', 'Linear Algebra', 'Discrete Mathematics', 'Problem Solving'],
    'Reading & Learning': ['Book Reading', 'Research Papers', 'Active Recall', 'Spaced Repetition', 'Note Making', 'Course Learning', 'Deep Reading', 'Revision'],
    'Writing & Journaling': ['Daily Journaling', 'Creative Writing', 'Storytelling', 'Essay Writing', 'Reflection', 'Research Writing', 'Editing', 'Vocabulary'],
    'Communication & English': ['Speaking Practice', 'Writing Skills', 'Vocabulary', 'Grammar', 'Presentation Skills', 'Listening', 'Interview Practice', 'Public Speaking'],
    'Language Learning': ['Vocabulary', 'Grammar', 'Listening', 'Speaking', 'Reading', 'Writing', 'Pronunciation', 'Conversation Practice'],
    'Art & Drawing': ['Sketching', 'Perspective', 'Shading', 'Digital Art', 'Colour Theory', 'Composition', 'Anatomy Studies', 'Creative Practice'],
    'Music & Instruments': ['Instrument Practice', 'Music Theory', 'Scales', 'Rhythm', 'Ear Training', 'Song Practice', 'Composition', 'Performance'],
    'Video Editing & Content Creation': ['Video Editing', 'Storyboarding', 'Motion Graphics', 'Colour Grading', 'Sound Design', 'Script Writing', 'Filming', 'Publishing'],
    'Fitness & Exercise': ['Strength Training', 'Mobility', 'Cardio', 'Calisthenics', 'Technique Practice', 'Recovery', 'Consistency', 'Skill Development'],
    'Yoga & Mindfulness': ['Breathwork', 'Meditation', 'Yoga Practice', 'Mindful Walking', 'Reflection', 'Relaxation', 'Focus Practice', 'Sleep Routine'],
    'Productivity & Time Management': ['Time Blocking', 'Planning', 'Deep Work', 'Task Management', 'Focus Sessions', 'Review', 'Organisation', 'Habit Building'],
    'Business & Entrepreneurship': ['Market Research', 'Business Strategy', 'Customer Discovery', 'Product Development', 'Marketing', 'Sales', 'Finance Basics', 'Execution'],
    'Personal Finance': ['Budgeting', 'Saving', 'Financial Literacy', 'Expense Tracking', 'Banking Basics', 'Goal Planning', 'Investing Education', 'Money Habits'],
    'Critical Thinking & Problem Solving': ['Logical Reasoning', 'Decision Making', 'Analytical Thinking', 'Research', 'Case Studies', 'Debugging', 'Mental Models', 'Reflection'],
    'Science & Research': ['Scientific Reading', 'Experiment Design', 'Data Analysis', 'Physics', 'Chemistry', 'Biology', 'Research Methods', 'Scientific Writing'],
    'Personal Development': ['Self-Reflection', 'Communication', 'Confidence Building', 'Consistency', 'Goal Setting', 'Emotional Skills', 'Learning Habits', 'Leadership'],
    'Personal Goals & Habits': ['Morning Routine', 'Daily Reading', 'Journaling', 'Learning Habit', 'Creative Practice', 'Personal Organisation', 'Mindful Routine', 'Consistency']
  };

  const generalTopics = ['Planning', 'Practice', 'Learning', 'Research', 'Review', 'Skill Building', 'Project Work', 'Reflection'];

  window.ChallengeHubTopicCatalog = Object.freeze({
    get(category) {
      return [...(topicsByCategory[category] || generalTopics)];
    },
    categories() {
      return Object.keys(topicsByCategory);
    }
  });
})();
