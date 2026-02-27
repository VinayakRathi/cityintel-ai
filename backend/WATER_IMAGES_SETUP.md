# Water Department Images Setup Guide

## Overview
You have provided 6 water-related issue images that need to be added to water department tickets in the database.

## Image Descriptions

1. **water-tap-leak.jpg** - Water tap with dripping water (leakage issue)
2. **pipeline-burst.jpg** - Major water pipeline burst with large overflow on street
3. **street-water-leak.jpg** - Water pipeline leak causing street flooding
4. **water-shortage-tanker.jpg** - Citizens collecting water from tanker (water shortage)
5. **sewage-discharge.jpg** - Sewage water discharge into water body (pollution)
6. **wastewater-discharge.jpg** - Industrial wastewater discharge (contamination)

## Setup Steps

### Step 1: Save Images
1. Save the 6 images you provided from the chat
2. Rename them according to the list above
3. Place them in: `backend/uploads/water-issues/`

### Step 2: Run the Script
```bash
cd backend
node add-water-images.js
```

### Step 3: Verify
The script will:
- Find existing water department tickets and add images to them
- OR create new sample tickets with these images if none exist
- Display a summary of updated tickets

## What the Script Does

### If Water Tickets Exist:
- Adds images to existing water department tickets
- Updates issue types and severity levels
- Maintains existing ticket data

### If No Water Tickets Exist:
- Creates 6 new water department tickets
- Each ticket gets one of the provided images
- Sets appropriate severity levels (3-5)
- Assigns to water department
- Sets SLA deadlines

## Issue Type Mapping

| Image | Issue Type | Severity |
|-------|-----------|----------|
| water-tap-leak.jpg | water_leak | 3 |
| pipeline-burst.jpg | pipeline_burst | 5 |
| street-water-leak.jpg | water_leak | 4 |
| water-shortage-tanker.jpg | water_shortage | 4 |
| sewage-discharge.jpg | sewage_discharge | 5 |
| wastewater-discharge.jpg | water_contamination | 5 |

## Expected Output

```
✅ Connected to MongoDB
📊 Found X water department tickets
✅ Added image to ticket: [ticket title]
...
✅ Successfully updated X water department tickets with images

📊 Summary:
   Total water tickets with images: 6
   Issue Types:
   - water_leak: 2 tickets
   - pipeline_burst: 1 tickets
   - water_shortage: 1 tickets
   - sewage_discharge: 1 tickets
   - water_contamination: 1 tickets
```

## Troubleshooting

### Images Not Showing in UI
- Check that images are in `backend/uploads/water-issues/`
- Verify filenames match exactly (case-sensitive)
- Ensure backend server is serving static files from `/uploads`

### Script Errors
- Make sure MongoDB is running
- Check `.env` file has correct `MONGODB_URI`
- Verify you're in the `backend` directory when running the script

## Manual Alternative

If you prefer to manually add images to tickets:

1. Open MongoDB Compass or mongo shell
2. Find water department tickets: `db.grievances.find({ department: 'water' })`
3. Update each ticket with image data:
```javascript
db.grievances.updateOne(
  { _id: ObjectId("ticket_id") },
  { 
    $push: { 
      images: {
        url: "/uploads/water-issues/water-tap-leak.jpg",
        publicId: "water-tap-leak.jpg",
        uploadedAt: new Date()
      }
    }
  }
)
```

## Next Steps

After adding images:
1. Restart backend server if running
2. Login to admin/municipal dashboard
3. Navigate to water department tickets
4. Verify images are visible in ticket details
5. Check that severity levels are updated correctly

---

**Note**: The images will be accessible at:
- `http://localhost:3000/uploads/water-issues/water-tap-leak.jpg`
- `http://localhost:3000/uploads/water-issues/pipeline-burst.jpg`
- etc.
