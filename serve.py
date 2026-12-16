# Dev server for Lustre: like `python3 -m http.server`, but tells the browser
# never to cache, so a refresh always loads the latest code.
import http.server, socketserver

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("", 5173), NoCache) as httpd:
    print("Lustre on http://localhost:5173")
    httpd.serve_forever()
