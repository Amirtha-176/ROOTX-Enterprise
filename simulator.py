"""Independent fixture producer. Only this process writes to its disposable demo database."""
import random
import sqlite3,json,tempfile,time
from pathlib import Path

def generate():
    now=int(time.time())
    from contextlib import closing
    with closing(sqlite3.connect(':memory:')) as source:
        source.execute('create table parcels(status text)')
        rng=random.Random(now//5)
        series=[]
        for minute in range(30):
            if minute==25:
                source.execute('alter table parcels rename column status to state')
            count=rng.randint(180,250)
            source.execute('delete from parcels')
            source.executemany('insert into parcels values (?)',[('Delivered',)]*count)
            try:
                done=len(source.execute('select status from parcels').fetchall())
            except sqlite3.OperationalError as exc:
                error=str(exc)
                done=0
            series.append([count,count-done])
    return dict(series=series,signal=dict(node='tracking',at=now),nodes={
        'tracking':dict(deps=['import','gateway'],events=[[now,'impact','Shipment updates delayed']]),
        'import':dict(deps=[],events=[[now-245,'change','Renamed column status to state'],[now-240,'error','Query failed · '+error]]),
        'gateway':dict(deps=[],events=[[now-60,'healthy','Gateway check passed']])})

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as folder:
        path=Path(folder)/'feed.db'
        with sqlite3.connect(path) as db:
            db.execute('create table telemetry(node text primary key,payload text)')
            db.execute('create table metrics(series text)')
            db.execute('create table alerts(node text,at integer)')
        print('Demo producer running at',path,flush=True)
        from server import serve
        import threading
        stop=threading.Event()
        ready=threading.Event()
        def produce():
            from contextlib import closing
            with closing(sqlite3.connect(path)) as writer:
                while not stop.is_set():
                    obj=generate()
                    with writer:
                        writer.execute('delete from metrics')
                        writer.execute('insert into metrics values (?)',(json.dumps(obj['series']),))
                        writer.execute('delete from alerts')
                        writer.execute('insert into alerts values (?,?)',('tracking',obj['signal']['at']))
                        writer.executemany('insert or replace into telemetry values (?,?)',[(k,json.dumps(v)) for k,v in obj['nodes'].items()])
                    ready.set()
                    stop.wait(5)
        worker=threading.Thread(target=produce,daemon=True)
        worker.start()
        ready.wait(10)
        try:
            serve(path,True)
        finally:
            stop.set()
            worker.join()
            db.close()
