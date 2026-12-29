GREENDEN GARDEN - how to run
1. Extract the zip.
2. To see contact messages / sign-ups / orders in the TERMINAL:
   - Windows: double-click start.bat      (or: node server.js   /   python server.py)
   - Mac/Linux: ./start.sh
   Then open http://localhost:3000 in the browser. Keep the terminal window open:
   every message sent from the Contact form appears there. They are also saved in data/messages.jsonl
3. Without the server you can still open index.html directly (internet needed for Tailwind CDN);
   messages are then only saved in the browser.
Payments are a demo - no real money is charged and card details are never stored.
