import socket, sys, time, os
kind = sys.argv[1]
def lan():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(("192.0.2.1", 9)); return s.getsockname()[0]
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.settimeout(6)
a = {"any0": ("0.0.0.0", 0), "anyP": ("0.0.0.0", 51234), "lan0": (lan(), 0), "lanP": (lan(), 51235), "loopP": ("127.0.0.1", 51236)}[kind] if kind != "tcp" else None
if kind == "tcp":
    t = socket.socket(); t.bind(("0.0.0.0", 51237)); t.listen(); time.sleep(6); sys.exit()
s.bind(a); print(kind, "bound", s.getsockname()[1] if a[1] else "port 0")
if len(sys.argv) > 2: s.sendto(b"x", ("192.0.2.9", 3478))
try: s.recvfrom(10)
except Exception as e: print(type(e).__name__)
