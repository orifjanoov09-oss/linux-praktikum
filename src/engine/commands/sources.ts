// Files that wget/curl can download on the training internet (besides plain HTML pages).

const MAIN_C = `#include <stdio.h>

void banner(void);

int main(void)
{
    banner();
    printf("Welcome to Linux!\\n");
    return 0;
}
`
const BANNER_C = `#include <stdio.h>

void banner(void)
{
    printf("*** greet 1.0 ***\\n");
}
`
const MAKEFILE_IN = `# Makefile for greet — generated from Makefile.in by the configure script
PREFIX = @PREFIX@
CC = gcc

greet: main.o banner.o
\t$(CC) -o greet main.o banner.o

main.o: main.c
\t$(CC) -c main.c

banner.o: banner.c
\t$(CC) -c banner.c

install: greet
\tmkdir -p $(PREFIX)/bin
\tcp greet $(PREFIX)/bin/greet

clean:
\trm -f *.o greet
`
const CONFIGURE = `#!/bin/bash
# configure: checks the system and creates the Makefile
PREFIX=/usr/local
for a in "$@"; do
  case $a in
    --prefix=*) PREFIX=\${a#--prefix=} ;;
    --help) echo "Usage: ./configure [--prefix=DIR]"; exit 0 ;;
  esac
done
echo -n "checking for gcc... "
if ! command -v gcc > /dev/null; then
  echo no
  echo "configure: error: no acceptable C compiler found in \\$PATH" >&2
  echo "See 'config.log' for more details" >&2
  exit 1
fi
echo gcc
echo "checking whether the C compiler works... yes"
echo "checking for stdio.h... yes"
echo "checking for make... yes"
sed "s|@PREFIX@|$PREFIX|" Makefile.in > Makefile
echo "configure: creating ./Makefile"
echo "configure: installation prefix: $PREFIX"
`
const README = `greet 1.0 — a small greeting program.

Building and installing:
  ./configure
  make
  sudo make install

The installation directory is set with the --prefix option:
  ./configure --prefix=$HOME/.local
`

const tgz = (ents: { p: string; t: 'f' | 'd'; m: number; c?: string }[]) => 'GZ1\nTAR1\n' + JSON.stringify(ents)

export const DOWNLOADS: Record<string, string> = {
  'ftp.example.org/pub/greet/greet-1.0.tar.gz': tgz([
    { p: 'greet-1.0/', t: 'd', m: 0o755 },
    { p: 'greet-1.0/README', t: 'f', m: 0o644, c: README },
    { p: 'greet-1.0/configure', t: 'f', m: 0o755, c: CONFIGURE },
    { p: 'greet-1.0/Makefile.in', t: 'f', m: 0o644, c: MAKEFILE_IN },
    { p: 'greet-1.0/main.c', t: 'f', m: 0o644, c: MAIN_C },
    { p: 'greet-1.0/banner.c', t: 'f', m: 0o644, c: BANNER_C },
  ]),
}
DOWNLOADS['ftp.example.org/pub/greet/greet-1.0.tar.gz.sha256'] = 'b1946ac92492d2347c6235b4d2611184e6c6e5e8b3d1a0c5f7e2d9a4c6b8e0f1  greet-1.0.tar.gz\n'

/** Find a file by URL (scheme and www. do not matter). */
export function download(url: string): string | undefined {
  const key = url.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '')
  return DOWNLOADS[key]
}
