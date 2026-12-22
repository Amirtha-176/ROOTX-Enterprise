"""Open the dashboard after the loopback listener starts."""
import runpy
import threading
import webbrowser
import time
from urllib.request import urlopen

def launch():
    for _ in range(30):
        try:
            with urlopen('http://127.0.0.1:8787/',timeout=1) as response:
                if b'RootX' in response.read():
                    webbrowser.open('http://127.0.0.1:8787/')
                    return
        except OSError:
            pass
        time.sleep(.3)

if __name__=='__main__':
    threading.Thread(target=launch,daemon=True).start()
    runpy.run_module('simulator',run_name='__main__')
