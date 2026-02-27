# Google Maps API Setup Guide

## Quick Setup Steps

### 1. Get Google Maps API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Maps JavaScript API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Maps JavaScript API"
   - Click "Enable"
4. Create an API Key:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "API Key"
   - Copy your API key

### 2. Add API Key to Your Project

Open `frontend/.env` and replace `YOUR_API_KEY_HERE` with your actual API key:

```env
REACT_APP_GOOGLE_MAPS_API_KEY=AIzaSyC...your-actual-key-here
```

### 3. Restart Frontend Server

After adding the API key, restart your frontend server:

```bash
# Stop the current server (Ctrl+C)
# Then restart it
cd frontend
npm start
```

### 4. Test the Heatmap

1. Login to Water Department admin
2. Click the "🗺️ Heatmap" tab
3. You should now see the map with ticket markers

## Troubleshooting

### Still seeing "Google Maps API Key not configured"?

- Make sure you saved the `.env` file
- Restart the frontend server completely
- Check that the API key doesn't have any extra spaces
- Verify the Maps JavaScript API is enabled in Google Cloud Console

### API Key Restrictions (Optional but Recommended)

For production, restrict your API key:
1. Go to Google Cloud Console > Credentials
2. Click on your API key
3. Under "Application restrictions", select "HTTP referrers"
4. Add your domain (e.g., `localhost:3001` for development)
5. Under "API restrictions", select "Restrict key" and choose "Maps JavaScript API"

## Free Tier Limits

Google Maps provides $200 free credit per month, which covers:
- ~28,000 map loads per month
- More than enough for development and small deployments
