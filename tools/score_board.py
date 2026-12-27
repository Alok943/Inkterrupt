"""Offline report for tools.compare_board. No credentials or network required."""
from collections import Counter
from html import escape
from math import ceil
import json
import re
from statistics import median

from apps.api.playground import parse_cue, compile_expression
from tools.compare_board import OUT, CASES, GEM, SAR

GRAPHS = {
    "quadratic": (lambda x:x*x-9, [(-3,0),(3,0),(0,-9)], (-5,5)),
    "linear": (lambda x:2*x-4, [(2,0),(0,-4)], None),
    "asymmetric": (lambda x:x*x-2*x-8, [(-2,0),(4,0)], None),
    "pole": (lambda x:1/x, [(2,.5)], (-5,5)),
    "touch": (lambda x:(x-2)**2, [(2,0)], (-2,6)),
}


def assess(row):
    raw=row["raw"].strip()
    cues=list(re.finditer(r"\[\[(.*?)\]\]",raw,re.S))
    parsed=[parse_cue(m[1]) for m in cues]
    kinds=[c["kind"] for c in row["board"]]
    stats=Counter()
    if row["case"]!="quiz":
        stats["first"]=int(bool(cues and cues[0].start()==0 and parsed[0]))
        stats["clean"]=int(bool(stats["first"] and all(parsed) and not re.search(r"\]\]\s*\[\[", raw)))
        stats["quiz"]=int(kinds.count("quiz")==1 and kinds[-1]=="quiz")
        stats["model_quiz"]=int(any(c and c["kind"]=="quiz" for c in parsed))
    else:
        stats["hint"]=int(not kinds and not cues)
    stats["commands"]=len(cues)
    stats["accepted"]=sum(bool(c) for c in parsed)
    stats["preserved"]=sum(bool(c and c["kind"]==m[1].partition(":")[0]) for c,m in zip(parsed,cues))
    if row["case"] in GRAPHS:
        f,points,domain=GRAPHS[row["case"]]
        plot=next((b["plot"] for b in row["board"] if b["kind"]=="plot"),None)
        if plot:
            fn=compile_expression(plot["expr"])
            lo,hi=plot["xMin"],plot["xMax"]
            xs=[lo+(hi-lo)*i/20 for i in range(21)]
            stats["curve"]=int((not domain or domain==(lo,hi)) and
                all(abs(fn(x)-f(x))<1e-7 for x in xs if x or row["case"]!="pole"))
            stats["marks"]=sum(any(abs(m["x"]-x)<1e-7 and abs(m["y"]-y)<1e-7
                                   for m in plot["marks"]) for x,y in points)
            stats["full"]=int(bool(stats["curve"]) and stats["marks"]==len(points))
    return stats


def stats(rows):
    out={}
    for m in (SAR,GEM):
        records=[row for row in rows if row["model"]==m]
        result=Counter()
        for row in records:
            result.update(assess(row))
        summary=dict(result)
        for k in ("token","phrase","board_ms","finish"):
            xs=sorted(row[k]-row["request"] for row in records if k in row)
            summary[k]=[median(xs),xs[ceil(.90*len(xs))-1],len(xs)]
        out[m]=summary
    return out


def main():
    records=[json.loads(line) for line in (OUT/"runs.jsonl").read_text(encoding="utf8").splitlines()]
    table={(r["model"],r["case"]):r for r in records if not r.get("error")}
    if len(table)!=2*len(CASES):
        raise SystemExit("Incomplete run. Inspect provider status before comparing.")
    rows=list(table.values())
    summary=stats(rows)
    print(json.dumps(summary,indent=1))
    for k in ("token","phrase","board_ms","finish"):
        print(k,'Sarvam faster',sum(a[k]-a["request"]<b[k]-b["request"] for name,_,_ in CASES
              for a,b in [(table[SAR,name],table[GEM,name])] if k in a and k in b))
    print("Gemini input/output/thinking", [sum(r["tokens"][i] for r in rows if "tokens" in r) for i in range(3)])
    html=['''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Inkterrupt · Live board comparison</title>
<style>body{max-width:1050px;margin:auto;padding:5%;font:16px/1.5 system-ui;color:#162f4b;background:#f8f6ee}
h1{font: bold 2.25rem Georgia;margin:.4em 0}small{font-weight:700;letter-spacing:.08em;color:#93501d}
table{border-collapse:collapse;width:100%;background:white}th,td{padding:10px;border-bottom:1px solid #ddd;text-align:left}
details{padding:14px;background:white;margin:10px 0;border-radius:8px}summary{cursor:pointer;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:16px}
article{min-width:0}pre{font:14px/1.6 system-ui;white-space:pre-wrap;overflow-wrap:anywhere;background:#f5f2e8;padding:12px}
strong{color:#086657}h3{margin-bottom:4px}</style>
<small>INKTERRUPT &nbsp; / &nbsp; SYNTHETIC TEST</small>
<h1>Timing and board control</h1>
<p>15 matched questions, one run each, alternating order. Same instructions and board parser. Model times start at request dispatch. Speech readiness is the point at which synthesis can begin. No microphone, audio generation or browser playback.</p>
<table><tr><th>Measure</th><th>Sarvam 105B</th><th>Gemini 3.5 Flash-Lite</th></tr>''']
    for k,label,n in [("token","First model text",0),("phrase","First speakable phrase",0),
        ("board_ms","First board cue",0),("finish","Stream consumed through app cutoff",0),
        ("first","Starts with an accepted cue",14),
        ("accepted","Accepted commands", -1),("clean","Cue first, parsed and no stacked cues",14),
        ("curve","Requested graph and range",5),("marks","Requested landmarks retained",9),
        ("full","Graphs with all requested marks",5),("model_quiz","Quiz generated by model",14),
        ("quiz","Final quiz including app fallback",14),("hint","Hint preserves the board",1)]:
        html.append('<tr><td>'+label+'</td>')
        for m in (SAR,GEM):
            x=summary[m].get(k,0)
            text=f'{x}/{summary[m]["commands"] if n==-1 else n}' if n else f'{x[0]:g} / {x[1]} ms'
            html.append('<td>'+text+'</td>')
        html.append('</tr>')
    html.append('''</table><p>Timing cells show median / 90th percentile (nearest rank). Board timing excludes the hint-only question. The graph checks sample the requested function and verify the requested marks. Accepted commands include safe substitutions. Syntax checks do not judge teaching correctness. A single run per question can be sensitive to provider load.</p>
<h2>Inspect responses</h2><p>Open a question to compare accepted board content, speakable text and the model stream up to the tutor’s cutoff.</p>''')
    for i,(name,lang,question) in enumerate(CASES,1):
        html.append(f'<details><summary>{i:02} · {lang.upper()} · {escape(question)}</summary><div class="grid">')
        for m in (SAR,GEM):
            row=table[m,name]
            board='\n'.join(c["kind"]+" · "+" | ".join(c["labels"]) for c in row["board"])
            speech=' '.join(row['speech'])
            html.append(f'<article><h3>{m}</h3><strong>{row["phrase"]-row["request"]} ms to speech-ready text</strong><pre>{escape(board or "Board unchanged")}</pre><p>{escape(speech)}</p><details><summary>Model stream</summary><pre>{escape(row["raw"])}</pre></details></article>')
        html.append('</div></details>')
    (OUT/"metrics.json").write_text(json.dumps(summary,indent=2),encoding="utf8")
    (OUT/"comparison.html").write_text(''.join(html)+'</html>',encoding='utf8')


if __name__=="__main__":
    main()
