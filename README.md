# Quadcopter simulator

**English** | [Italiano](README.it.md)

Fly real drones inside your own 3D surveys. A quadcopter simulator that runs in the browser, on computers and phones, with nothing to install.

**[Try it now](https://agespoom.github.io/quadcopter-simulator/)**

![A drone flying in the demo scene](docs/flight.jpg)

- **Your own places:** load a photogrammetry mesh (OBJ, GLB, PLY) and fly in it, with collisions against the real geometry.
- **Twelve drones:** from a 6.5 kg professional quadcopter to a 27 g micro, tuned on published specifications.
- **Real physics:** six degrees of freedom, motors, propellers, battery, wind and ground effect, 1000 steps per second.
- **Your controls:** on-screen sticks, keyboard or a USB radio controller.
- **Whole cities:** 60 to choose from, such as Helsinki, Seville, Granada, Lyon and Hamburg, streamed while you fly.
- **Private:** your files stay on your device.

## Start

1. Download the project (**Code > Download ZIP**) and unzip it.
2. Open `index.html` in Chrome or Edge.

The interface is in English and Italian: change it in **Menu > Language**. The font is downloaded from Google Fonts; without a connection a system font is used.

To run it online, publish the folder on any static web host. With GitHub Pages: **Settings > Pages > Deploy from a branch**. Phones need this, because they cannot open the folder directly.

## Guide

### Fly

You start in the air, in GPS mode. After **Restart** the drone is on the ground: push the left stick up to take off.

| Control | On screen / radio (mode 2) | Keyboard |
|---|---|---|
| Height, or throttle in Acro | Left stick, up and down | W, S |
| Rotation | Left stick, sideways | A, D |
| Forward and back | Right stick, up and down | Up and down arrows |
| Sideways | Right stick, sideways | Left and right arrows |
| Restart, sound | Buttons | R, M |

| Mode | What it does |
|---|---|
| **GPS** | Release the sticks and the drone stays where it is |
| **Angle** | Holds height and tilt, but the wind carries it away |
| **Acro** | You control rotation rates and throttle directly, with no help |

The **View** button switches between chase, on board, from the ground and close-up.

### Load a survey

![Choosing the take-off point](docs/takeoff.jpg)

![Flying into the model](docs/survey.jpg)

*The house in these pictures is a test model, not a real survey.*

1. Press **Load** and select all the files together: OBJ, MTL and images. A ZIP works too, and so do GLB, glTF and PLY with faces. On a computer you can also drag them onto the page.
2. Tap the take-off point. If the model lies on its side, press **Turn upright**.
3. Press **Fly from here**.

Good to know:

- Georeferenced coordinates are fine as they are.
- Point clouds (LAS, LAZ, E57) do not work: export a mesh.
- Draco or meshopt compressed GLB files do not work: export them without compression.
- On a phone, start with less than 1 million triangles. Textures are reduced automatically.
- Loading a survey sets the wind to zero, because walls only shelter you from it in part.
- The unit and the vertical axis can be changed in **Menu > Scene**.

### Fly over a city

In **Menu > Cities to fly over** choose a city and press **Go**. Choose a place or tap the map, then press **Fly from here**. The whole city arrives while you fly: full detail around the drone, lighter pieces far away. Nothing to download, but you need an internet connection, and it uses a lot of data: avoid mobile networks.

| Country | Cities | Source and licence |
| --- | --- | --- |
| Finland | Helsinki | City of Helsinki, CC BY 4.0 |
| Spain | 31 towns in Andalusia, Extremadura and Murcia | IGN, PNOA 3D 2025, CC BY 4.0 |
| Germany | Hamburg | LGV Hamburg, dl-de/by-2-0 |
| Germany | 22 towns in Brandenburg, including Potsdam | GeoBasis-DE/LGB, dl-de/by-2-0 |
| France | Lyon, Strasbourg, Lille, Clermont-Ferrand | Local authorities and CRAIG, Licence Ouverte 2.0 |
| Luxembourg | Luxembourg | ACT, CC0 |

The credit of each city is shown at the bottom of the screen: keep it in the images and videos you share. Each city depends on its own public server, so one may stop answering for a while. `tools/check-cities.html` tests them all.

#### Cities to download

Some cities publish photorealistic 3D meshes as open data. Helsinki, for example, can be downloaded from its [map service](https://kartta.hel.fi): open **Layers > 3D City Models > Triangle Mesh Model**, choose the OBJ mesh and click an area.

- Load the ZIP as it is, or select several ZIPs of neighbouring areas together: they are joined into one scene.
- Packages with levels of detail are supported. The finest level that fits in memory is used.
- Start with a few neighbouring areas: each Helsinki tile is about 150 m wide and can hold almost a million triangles.
- Use a computer, because these files are heavy. Check the licence of the data before you share images or videos.

### USB radio controller

1. Connect it with a USB **data** cable, turn it on and move a stick.
2. Follow the calibration: it finds axes and directions by itself and remembers them.
3. In the Menu you can assign buttons to flight mode, view and restart.

It works with controllers the system sees as a joystick or gamepad. In Acro, remove the throttle spring if yours is adjustable. If the signal is lost in flight, the drone switches to GPS and holds its position, then gives you back control and flight mode as soon as the controller returns. The menu shows how many times it happened and for how long. On Android it depends on the phone; iPhone accepts only common gamepads such as Xbox or PlayStation.

### Flight log

The simulator always keeps the last 15 minutes in memory (8 on a phone): raw controller readings, commands, what the flight controller asks for and what the drone does. **Menu > Flight log** lists the anomalies found, such as a vanished controller or a drone that does not follow the command. When something feels wrong press **L**, or the controller button assigned to “Mark in the log”, then save the log as a CSV file before closing the page. Nothing is sent anywhere.

### If it stutters

Open **Menu > Graphics**. It shows the frame rate and which graphics card is in use. If a Windows laptop uses the integrated one, set your browser to **High performance** in the Windows graphics settings. Otherwise lower the quality or the texture size.

## Drones

![The twelve drones](docs/drones.jpg)

| Drone | Weight | Endurance used | Top speed | Specifications |
|---|---|---|---|---|
| DJI Matrice 350 RTK | 6.47 kg | 50 min * | 23 m/s | [DJI](https://enterprise.dji.com/matrice-350-rtk/specs) |
| DJI Matrice 4E | 1.22 kg | 42 min | 21 m/s | [DJI](https://enterprise.dji.com/matrice-4-series/specs) |
| DJI Mavic 3 Enterprise | 915 g | 38 min | 21 m/s | [DJI](https://enterprise.dji.com/mavic-3-enterprise/specs) |
| DJI Phantom 4 RTK | 1.39 kg | 28 min * | 16 m/s | [DJI](https://enterprise.dji.com/phantom-4-rtk/specs) |
| DJI Mini 4 Pro | 249 g | 30 min | 16 m/s | [DJI](https://www.dji.com/mini-4-pro/specs) |
| DJI Neo | 135 g | 18 min | 16 m/s | [DJI](https://www.dji.com/neo/specs) |
| Ryze Tello | 80 g | 11.5 min * | 8 m/s | [Dr Drone](https://drdrone.ca/pages/tello-technical-specifications) |
| DJI Avata 2 | 377 g | 21 min | 27 m/s | [DJI](https://www.dji.com/avata-2/specs) |
| iFlight Nazgul Evoque F5 | 695 g | 8 min | 53 m/s | [iFlight](https://shop.iflight.com/Nazgul-Evoque-F5-V2-6S-Pro1954) |
| BETAFPV Meteor75 Pro | 45 g | 6.5 min | 15 m/s * | [BETAFPV](https://betafpv.com/collections/all/products/meteor75-pro-brushless-whoop-quadcopter) |
| BETAFPV Meteor65 Pro | 31 g * | 4.5 min | 12 m/s * | [Tiny Whoop](https://www.tinywhoop.com/products/meteor65-pro-2022) |
| Bitcraze Crazyflie 2.1 | 27 g | 7 min | 5 m/s * | [Bitcraze](https://www.bitcraze.io/products/crazyflie-2-1) |

\* Estimated. The Menu lists what is estimated for each drone. Motors and air drag are tuned so the simulated drone matches these figures: endurance is within 12%.

## Limits

- Position error is a slow random drift, not a simulation of the satellites.
- Obstacles shelter from the wind in a simplified way: the air does not flow around buildings.
- Thin objects such as cables are often missing from photogrammetry, so you fly through them.
- It is a simulator for fun and practice. Do not use it to decide whether a real flight is safe.

## For developers

Plain JavaScript, no build step. The physics engine (`js/engine.js`) and the mesh reader with collisions (`js/mesh.js`) have no dependencies and also run in Node.

```
npm test             physics, collisions, file reading, translations
npm run build        packs everything into dist/QuadcopterSimulator.html
npm run calibrate    computes the drone parameters from published data
```

To add a language, add a block to `js/i18n.js` and an option in `index.html`. To add a drone, see `tools/calibrate.js`.

## Licence

Copyright © 2026 Alessandro Puddinu. Released under the [PolyForm Noncommercial License 1.0.0](LICENSE.md): you can use, study, change and share it for any noncommercial purpose, keeping the licence and the copyright notice. Commercial use is not allowed without the author's permission.

It includes three.js, 3DTilesRendererJS and the Draco decoder, which keep their own licences: see [third-party code](vendor/THIRD-PARTY.md).

The 3D shapes are generic for each type of drone, with real dimensions: they are not reproductions of the products. Product names and trademarks belong to their owners. This project is not affiliated with or endorsed by them.
