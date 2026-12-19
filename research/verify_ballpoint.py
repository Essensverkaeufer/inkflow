"""Check InkFlow's generated ballpoint journal with inkterop's wire reader."""
import sys
import zipfile
from inkterop.formats.goodnotes.wire import fields_by_number, split_delimited, apple_lz4_decompress
from inkterop.formats.goodnotes.reader import parse_tpl

def value(record, field):
    return fields_by_number(record)[field][0].value

with zipfile.ZipFile(sys.argv[1]) as archive:
    assert archive.testzip() is None
    assert value(archive.read("schema.pb"), 1) == 35
    events = list(split_delimited(archive.read("index.events.pb")))
    device = value(value(events[0], 30), 13)
    for page in split_delimited(archive.read("index.notes.pb")):
        path = value(page, 2).decode()
        assert path == 'notes/' + value(page, 1).decode()
        records = list(split_delimited(archive.read(path)))
        assert len(records) % 2 == 0
        for header, body in zip(records[::2], records[1::2]):
            pen = value(body, 7)
            assert value(header, 1) == value(pen, 1)
            assert value(header, 2) == value(pen, 15)
            assert value(header, 8) == device
            assert value(header, 16) == value(pen, 21) == 24
            sections = parse_tpl(apple_lz4_decompress(value(pen, 2)))
            assert [s for _,s,_ in sections] == ['v','u','v','uu','uuuu','v','f']
            _, width, commands, anchors, segments, version, _ = [s for _,_,s in sections]
            assert commands == [0] + [1]*len(segments)
            assert len(anchors) == 1 and version == [1] and width[0] > 0
        print(len(records)//2, 'paired strokes verified')
