# podio ROOT test files

From [podio-reader](https://github.com/eic/podio-reader)'s `test-data/`
(MIT), where `make_files.py` (`make_files_017.py` for podio 0.17) writes
them. Each `.edm4hep2json.json` is `edm4hep2json` of the file of the same
name, run with the podio/EDM4hep that wrote it.

| file | podio | EDM4hep | eede schema |
|---|---|---|---|
| `podio-1.10_ttree.edm4hep.root` | 1.10 | 1.3 | 7 |
| `podio-1.10_rntuple.edm4hep.root` (RNTuple; same events) | 1.10 | 1.3 | 7 |
| `podio-1.2_ttree.edm4hep.root` | 1.2 | 0.99.1 | 2 |
| `podio-0.17_ttree.edm4hep.root` | 0.17 | 0.10 | 1 |
