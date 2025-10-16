# Video Setup for MyRoomScene

## Required Video File

The 3D room scene requires a video file to display on the TV screen.

**Location:** `/public/NoMorePain_720.mp4`

**Requirements:**
- Format: MP4
- Recommended resolution: 720p or higher
- The video will be displayed on the TV object in the 3D scene

## How to Add the Video

1. Place your video file in the `/public` folder
2. Name it `NoMorePain_720.mp4` (or update the filename in `MyRoomScene.tsx` line 228)
3. The video will automatically load when the scene is initialized

## Alternative

If you don't have the video file yet, you can:
- Comment out line 228 in `MyRoomScene.tsx`: `scene.add(createVideoPlane('NoMorePain_720.mp4'));`
- Or replace with a different video filename
