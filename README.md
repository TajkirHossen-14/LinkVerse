<div align="center">
<p align="center">
  <img src="Assets/Banner/LinkVerse_Banner.png" alt="LinkVerse Banner" width="100%">
</p>

# 🔗 [LinkVerse](https://link-verse-eight.vercel.app)

### One Link, Every Shape

Free tool to shorten links and instantly turn them into customizable QR codes and barcodes – no sign-up needed.

<img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" height="21.5"> 
<img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css&logoColor=white" height="21.5"> 
<img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" height="21.5"> <br> <br> 

</div>

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>

## 📌 Table of Contents

- [✨ Features](#️-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [🚀 Getting Started](#-getting-started)
- [📁 Project Structure](#-project-structure)
- [❓ FAQ](#-faq)
- [🤝🏼 Contributing](#️-contributing)
- [📜 License](#-license)
- [⭐ Support](#-support)

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>

## ✨ Features

- 🔗 **Link Shortener** – Turn any long URL into a short, shareable link (TinyURL primary, is.gd fallback)
- 🏷️ **Custom Alias** – Set your own short link name via is.gd (5–30 chars, letters/numbers/underscores)
- 📱 **QR Code Generator** – Custom colors, separate corner-marker color, gradient fills, logo embed, error-correction level, custom frames, style presets, shareable style links, export as PNG / SVG / PDF
- 📊 **Barcode Generator** – Code128, EAN-13, EAN-8, UPC-A, Code39, ITF, and Codabar with live validation and format hints
- 🔍 **QR Decode** – Upload any QR image and read its contents back in-browser
- 📦 **Batch Generation** – Generate up to 25 short links, QR codes, or barcodes at once; download as ZIP
- 🕒 **Local History** – Last 15 generations saved in your browser; export as CSV or JSON
- 🌗 **Dark / Light Theme** – Toggle it, and it remembers your choice
- 🚫 **No Sign-Up** – 100% free, no account required
- 📴 **Offline Support** – Service worker caches the app shell and CDN libraries

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>

## 🛠️ Tech Stack

| Purpose | Tool |
|---|---|
| ⚡ Core | HTML, CSS, JavaScript (static site, no backend) |
| 🔗 Link Shortening | [TinyURL API](https://tinyurl.com/app/dev) (primary) + [is.gd](https://is.gd/apishorteningreference.php) (fallback, custom alias) |
| 🧩 QR Codes | [qr-code-styling](https://github.com/kozakdenys/qr-code-styling) |
| 📊 Barcodes | [JsBarcode](https://github.com/lindell/JsBarcode) |
| 📄 PDF Export | [jsPDF](https://github.com/parallax/jsPDF) |
| 📦 Batch ZIP | [JSZip](https://github.com/Stuk/jszip) |
| 🔍 QR Decode | [jsQR](https://github.com/cozmo/jsQR) |
| 💾 Storage | `localStorage` (history, theme, QR presets) |
| 📴 Offline | Service Worker (`sw.js`) |

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>

<!--
## 📸 Screenshots

_Add screenshots or a demo GIF here once the UI is ready._

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>
-->

## 🚀 Getting Started

No build step, no dependencies to install – just clone and open.

```bash
# Clone the repo
git clone https://github.com/TajkirHossen-14/LinkVerse.git

# Move into the project folder
cd LinkVerse

# Open index.html in your browser
```

> **Note:** The service worker only registers over `http(s)`, so offline caching activates on a deployed site or local server, not when opening `index.html` directly from the filesystem.

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>

## 📁 Project Structure

```
LinkVerse/
│
├── index.html 
│        
├── css/
│   └── style.css
│
├── js/
│   └── app.js  
├── sw.js                            
│                       
├── Assets/
│   ├── Banner/
│   └── Favicon/
│
├── LICENSE 
│
└── README.md
```

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>

## ❓ FAQ

<details>
<summary><strong>Is LinkVerse free to use?</strong></summary>
Yes – every tool on LinkVerse is free, with no sign-up required.
</details>

<details>
<summary><strong>Do the short links expire?</strong></summary>
Short links stay active as long as the underlying shortening service keeps them live.
</details>

<details>
<summary><strong>What's the difference between a QR code and a barcode?</strong></summary>
QR codes hold more data and scan from any angle; barcodes are the familiar single-direction stripes used for retail and inventory scanning.
</details>

<details>
<summary><strong>Can I customize the QR code with my own colors or logo?</strong></summary>
Yes – set your own colors or a linear/radial gradient, choose a frame, pick an error-correction level, and drop a logo into the center. You can save the whole look as a preset or copy a shareable style link.
</details>

<details>
<summary><strong>Which barcode formats are supported?</strong></summary>
Code128, EAN-13, EAN-8, UPC-A, Code39, ITF, and Codabar.
</details>

<details>
<summary><strong>Do I need an account?</strong></summary>
No account or email is required for any tool.
</details>

<details>
<summary><strong>Can I download what I generate?</strong></summary>
Yes – export QR codes and barcodes as PNG or SVG (QR also supports PDF). Batch runs can be downloaded as a single ZIP archive, and your history exports as CSV or JSON.
</details>

<details>
<summary><strong>Can I read an existing QR code?</strong></summary>
Yes – upload a QR image in the QR tab and LinkVerse decodes it back to text in your browser. Nothing is uploaded anywhere.
</details>

<details>
<summary><strong>Does LinkVerse work offline?</strong></summary>
After your first visit the page and its libraries are cached by a service worker, so the QR and barcode tools keep working offline. Link shortening still needs a connection.
</details>

<details>
<summary><strong>Is my data stored anywhere?</strong></summary>
Your history is saved locally in your browser only; LinkVerse doesn't store it on a server.
</details>

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>

## 🤝🏼 Contributing

Contributions, issues, and feature requests are welcome!
Feel free to check the [issues page](https://github.com/TajkirHossen-14/LinkVerse/issues) or open a pull request.

1. Fork the project
2. Create your feature branch (`git checkout -b Feature/Amazing-Feature`)
3. Commit your changes (`git commit -m 'Add Some Feature'`)
4. Push to the branch (`git push origin Feature/Amazing-Feature`)
5. Open a Pull Request

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>

## 📜 License

This project is licensed under the [MIT License](LICENSE).

<img width="100%" src="https://capsule-render.vercel.app/api?type=rect&color=5d77fc&height=2&section=header"/>

## ⭐ Support

If you find LinkVerse useful, consider giving it a star ⭐
