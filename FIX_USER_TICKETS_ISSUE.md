# 🔧 Fix: Tickets Not Showing for Users

## Problem
Users cannot see their submitted tickets in the "Track Tickets" page.

## Root Cause
The `citizenId` field in tickets might not match the user's `id` from the JWT token due to type mismatch (ObjectId vs String).

## Solution

### Step 1: Debug the Issue

Run the debug script to see what's happening:

```bash
cd backend
node debug-user-tickets.js
```

This will show you:
- All users and their IDs
- All tickets and their citizenIds
- Which tickets match which users
- Any mismatches

### Step 2: Fix the Issue

Run the fix script to correct all citizenId formats:

```bash
cd backend
node fix-citizen-ids.js
```

This will:
- Convert all ObjectId citizenIds to strings
- Ensure consistency across all tickets
- Show summary of fixes

### Step 3: Verify the Fix

1. **Check backend logs** when user loads tickets:
   ```
   🔍 DEBUG - GET /my-tickets
   🔍 DEBUG - citizenId: 507f1f77bcf86cd799439011
   🔍 DEBUG - Found tickets: 3
   ```

2. **Test in browser:**
   - Login as citizen
   - Go to "Track Tickets"
   - Click "Load All My Tickets"
   - Tickets should appear

### Step 4: If Still Not Working

#### Check 1: User Session
```javascript
// In browser console
console.log(localStorage.getItem('user'));
console.log(localStorage.getItem('token'));
```

If user or token is null/invalid:
- Logout and login again
- This will refresh the JWT token

#### Check 2: Backend Logs
Look for these messages in backend console:
```
🔍 DEBUG - GET /my-tickets
🔍 DEBUG - req.user: { id: '...', name: '...', role: 'citizen' }
🔍 DEBUG - citizenId: 507f1f77bcf86cd799439011
🔍 DEBUG - Found tickets: 0
```

If `Found tickets: 0` but you know tickets exist:
- Run the debug script again
- Check if citizenId in database matches user id

#### Check 3: Database Query
```bash
# Connect to MongoDB
mongosh

# Use your database
use cityintel

# Find tickets for a specific user
db.grievances.find({ citizenId: "YOUR_USER_ID_HERE" })

# Check all tickets
db.grievances.find({}, { citizenId: 1, citizenName: 1, title: 1 })
```

## Common Issues & Fixes

### Issue 1: "You have not submitted any tickets yet"
**Cause:** No tickets found for user ID

**Fix:**
1. Run `node backend/fix-citizen-ids.js`
2. Logout and login again
3. Try loading tickets

### Issue 2: Tickets show in database but not in UI
**Cause:** Frontend not receiving tickets from backend

**Fix:**
1. Check browser console for errors
2. Check Network tab for API response
3. Verify API_URL in frontend .env:
   ```
   REACT_APP_API_URL=http://localhost:3000/api
   ```

### Issue 3: "Unauthorized" error
**Cause:** Invalid or expired JWT token

**Fix:**
1. Logout
2. Login again
3. This will generate new token

### Issue 4: citizenId is ObjectId instead of String
**Cause:** Old tickets created before fix

**Fix:**
Run the fix script:
```bash
node backend/fix-citizen-ids.js
```

## Prevention

To prevent this issue in the future, the code now:

1. **Always converts citizenId to string** when creating tickets:
   ```javascript
   const citizenIdString = String(citizenId);
   ```

2. **Tries multiple query formats** when fetching tickets:
   ```javascript
   { $or: [
     { citizenId: citizenIdString },
     { citizenId: citizenId },
     { citizenId: citizenId.toString() }
   ]}
   ```

3. **Validates user session** on component mount:
   ```javascript
   if (!storedUser.id || !token) {
     navigate('/login');
   }
   ```

## Testing Checklist

After applying fixes:

- [ ] Run debug script - no mismatches found
- [ ] Run fix script - all tickets updated
- [ ] Logout and login as citizen
- [ ] Navigate to "Track Tickets"
- [ ] Click "Load All My Tickets"
- [ ] Tickets appear in list
- [ ] Can expand ticket details
- [ ] Can search tickets by ID/title
- [ ] Can delete tickets (if allowed)

## Quick Fix Commands

```bash
# 1. Debug
cd backend
node debug-user-tickets.js

# 2. Fix
node fix-citizen-ids.js

# 3. Restart backend
npm start

# 4. In browser: Logout and login again
```

## Still Having Issues?

If tickets still don't show after all fixes:

1. **Check if tickets actually exist:**
   ```bash
   mongosh
   use cityintel
   db.grievances.countDocuments()
   ```

2. **Create a test ticket:**
   - Login as citizen
   - Report a new issue
   - Check if it appears in "Track Tickets"

3. **Check backend logs for errors:**
   - Look for any error messages
   - Check if API endpoint is being called
   - Verify database connection

4. **Clear browser cache:**
   - Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
   - Or clear all browser data

## Contact Support

If none of the above works, provide:
1. Output of `node backend/debug-user-tickets.js`
2. Backend console logs when loading tickets
3. Browser console errors
4. Network tab showing API request/response

---

**This should fix the issue! 🎉**

Most likely, running the fix script and logging in again will resolve the problem.
