INSERT INTO user_data (user_id, data, updated_at) 
VALUES (
  'deepanshuverma966@gmail.com', 
  '{"tasks":[],"expenses":[],"notes":[],"habits":[],"habitHistory":{},"meals":[],"callReminders":[],"completedCallReminders":[],"bucketList":[],"visionBoard":[],"journalEntries":[],"quotes":[],"streakData":{},"alarms":[],"movies":[],"trash":[],"budget":null,"budgetAlerts":[],"darkMode":true,"links":[],"engagementStats":{},"locationReminders":[],"lastRolloverDate":null,"onboardingCompleted":true}', 
  datetime('now')
)
ON CONFLICT(user_id) DO NOTHING;
