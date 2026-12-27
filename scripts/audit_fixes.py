"""
Deterministic audit fixes, duplicate merges, taxonomy overrides, and medical/editorial
corrections produced by the 6-agent adversarial audit (2026-12-24).
All batch indices are guarded at runtime against expected sourceRef strings.
"""
from __future__ import annotations
import re
from typing import Any

EXTRA_VS_MUG3_DUPES: dict[int, str] = {143: 'MUG3-CH205-PATH-9332',
 148: 'MUG3-CH301-PHYS-0091',
 150: 'MUG3-CH5-PATH-1368',
 151: 'MUG3-CH205-PATH-9328',
 153: 'MUG3-CH205-PATH-0432',
 156: 'MUG3-CH205-PATH-9280',
 157: 'MUG3-CH5-PATH-5039',
 159: 'MUG3-CH205-PATH-9297',
 161: 'MUG3-CH203-PHYS-0136',
 164: 'MUG3-CH205-PATH-0186',
 165: 'MUG3-CH205-PATH-9293',
 166: 'MUG3-CH205-PATH-0046',
 167: 'MUG3-CH301-PATH-0017',
 170: 'MUG3-CH205-PATH-9323',
 173: 'MUG3-CH205-PATH-0050',
 178: 'MUG3-CH1-ANAT-0391',
 194: 'MUG3-CH205-PATH-0186',
 212: 'MUG3-CH205-PATH-0050',
 213: 'MUG3-CH301-PATH-0016',
 214: 'MUG3-CH5-PATH-4053',
 220: 'MUG3-CH205-PATH-0050',
 242: 'MUG3-CH5-PATH-3583',
 290: 'MUG3-CH5-PATH-1368',
 296: 'MUG3-CH7-MICR-0405',
 302: 'MUG3-CH5-PATH-4096',
 304: 'MUG3-CH5-PATH-4095',
 315: 'MUG3-CH205-PATH-0051',
 334: 'MUG3-CH301-PHYS-0096',
 343: 'MUG3-CH1-ANAT-0106',
 346: 'MUG3-CH1-ANAT-0883',
 377: 'MUG3-CH205-PATH-0067',
 379: 'MUG3-CH201-ANAT-0024',
 380: 'MUG3-CH1-ANAT-0860',
 383: 'MUG3-CH201-ANAT-9076',
 386: 'MUG3-CH201-ANAT-0033',
 387: 'MUG3-CH5-PATH-5013',
 388: 'MUG3-CH201-ANAT-0009',
 389: 'MUG3-CH1-ANAT-0293',
 394: 'MUG3-CH301-PATH-0243',
 397: 'MUG3-CH205-PATH-0099',
 399: 'MUG3-CH301-ANAT-0015',
 400: 'MUG3-CH5-PATH-5017',
 404: 'MUG3-CH1-ANAT-0442',
 429: 'MUG3-CH1-ANAT-0365',
 437: 'MUG3-CH202-HIST-9147',
 449: 'MUG3-CH1-ANAT-0743',
 450: 'MUG3-CH1-ANAT-0370',
 464: 'MUG3-CH201-ANAT-9081',
 491: 'MUG3-CH6-PHAR-0647',
 493: 'MUG3-CH206-PHAR-9401',
 499: 'MUG3-CH206-PHAR-9386',
 506: 'MUG3-CH6-PHAR-0632',
 519: 'MUG3-CH6-PHAR-0546',
 538: 'MUG3-CH6-PHAR-0632',
 539: 'MUG3-CH6-PHAR-0534',
 546: 'MUG3-CH206-PHAR-9386',
 585: 'MUG3-CH205-PATH-0191',
 588: 'MUG3-CH203-PHYS-9191',
 604: 'MUG3-CH5-PATH-5033',
 605: 'MUG3-CH202-HIST-0015',
 644: 'MUG3-CH301-PHYS-0068',
 677: 'MUG3-CH7-MICR-0330',
 678: 'MUG3-CH7-MICR-0317',
 680: 'MUG3-CH207-MICR-9248',
 683: 'MUG3-CH301-MICR-0007',
 684: 'MUG3-CH7-MICR-0325',
 686: 'MUG3-CH203-PHYS-0129',
 687: 'MUG3-CH203-PHYS-0072',
 692: 'MUG3-CH207-MICR-9260',
 697: 'MUG3-CH207-MICR-9248',
 703: 'MUG3-CH207-MICR-9238',
 720: 'MUG3-CH6-PHAR-0536',
 722: 'MUG3-CH7-MICR-0320',
 724: 'MUG3-CH7-MICR-0318',
 732: 'MUG3-CH7-MICR-0334',
 738: 'MUG3-CH205-PATH-0123',
 758: 'MUG3-CH202-HIST-0015',
 759: 'MUG3-CH203-PHYS-9145',
 782: 'MUG3-CH5-PATH-5039',
 783: 'MUG3-CH2-HIST-0439',
 791: 'MUG3-CH2-HIST-0504',
 800: 'MUG3-CH2-HIST-0244',
 806: 'MUG3-CH2-HIST-0333',
 821: 'MUG3-CH8-PARA-0114',
 878: 'MUG3-CH2-HIST-0500',
 883: 'MUG3-CH101-ANAT-0526',
 901: 'MUG3-CH2-HIST-0241',
 904: 'MUG3-CH7-MICR-0406',
 907: 'MUG3-CH205-PATH-9330',
 913: 'MUG3-CH2-HIST-0504',
 919: 'MUG3-CH8-PARA-0118',
 920: 'MUG3-CH7-MICR-0339',
 922: 'MUG3-CH7-MICR-0326',
 924: 'MUG3-CH5-PATH-5032',
 967: 'MUG3-CH203-PHYS-0118',
 988: 'MUG3-CH7-MICR-0405',
 989: 'MUG3-CH201-ANAT-9015',
 993: 'MUG3-CH7-MICR-0325',
 995: 'MUG3-CH205-PATH-0186',
 996: 'MUG3-CH5-PATH-5032',
 998: 'MUG3-CH8-PARA-0118',
 1023: 'MUG3-CH7-MICR-0328',
 1028: 'MUG3-CH7-MICR-0339'}

EXTRA_INTERNAL_DUPES: dict[int, int] = {8: 28,
 108: 9,
 144: 909,
 172: 906,
 279: 892,
 283: 200,
 309: 909,
 371: 896,
 420: 778,
 529: 921,
 595: 637,
 607: 647,
 625: 639,
 702: 685,
 752: 735,
 801: 886,
 882: 189,
 888: 594,
 905: 1016,
 923: 206,
 946: 932,
 963: 576,
 987: 197,
 994: 921,
 1012: 665}

RETIRE_EXISTING_DUPES: dict[str, int] = {'MUG3-CH1-ANAT-0736': 434}

EXISTING_RELOCATIONS: dict[str, tuple[int, str, int]] = {'MUG3-CH203-PHYS-0116': (206, 'pharma', 4), 'MUG3-CH205-PATH-0063': (201, 'anatomy', 14)}

EXISTING_ENRICHMENTS: dict[str, dict[str, str]] = {'MUG3-CH1-ANAT-0072': {'modelAnswer': 'It arises from S2–S4, exits via the greater sciatic '
                                       'foramen below piriformis, curves around the ischial spine '
                                       'and sacrospinous ligament, re-enters through the lesser '
                                       "sciatic foramen and enters the pudendal (Alcock's) canal, "
                                       'where it divides into its terminal branches: the inferior '
                                       'rectal nerve, perineal nerve, and dorsal nerve of the '
                                       'penis/clitoris.'},
 'MUG3-CH1-ANAT-0370': {'explanation_append': ' (Also called the infundibulopelvic ligament.)'},
 'MUG3-CH1-ANAT-0743': {'explanation_append': ' (Arises directly at the L2 vertebral level.)'},
 'MUG3-CH2-HIST-0500': {'explanation_append': ' (Ovulation occurs ~34–36 hours after LH surge '
                                              'onset and ~9–12 hours after LH peak.)'},
 'MUG3-CH6-PHAR-0534': {'explanation_append': ' (Co-prescribed with prednisone/prednisolone to '
                                              'prevent ACTH-driven mineralocorticoid excess.)'},
 'MUG3-CH7-MICR-0320': {'explanation_append': " (Classically produces the 'groove sign' across the "
                                              'inguinal ligament.)'},
 'MUG3-CH7-MICR-0328': {'explanation': 'Routine Giemsa Tzanck smears show multinucleated giant '
                                       'cells, nuclear molding, and ballooning degeneration '
                                       '(confirming HSV). Note: Cowdry A intranuclear inclusions '
                                       'are classically seen on H&E biopsy histology or Pap stain '
                                       'rather than Giemsa; PCR is the modern gold standard.'},
 'MUG3-CH7-MICR-0405': {'explanation_append': ' (Driven by loss of E-cadherin / CDH1.)'}}

TAXONOMY_OVERRIDES: dict[int, tuple[str, int]] = {13: ('microbiology', 2),
 248: ('pathology', 10),
 15: ('pathology', 9),
 26: ('pathology', 9),
 142: ('pathology', 10),
 143: ('pathology', 11),
 165: ('pathology', 8),
 166: ('pathology', 7),
 213: ('pathology', 8),
 240: ('pathology', 10),
 245: ('pathology', 11),
 247: ('pathology', 11),
 321: ('pathology', 13),
 328: ('pathology', 7),
 330: ('pathology', 9),
 355: ('anatomy', 9),
 360: ('anatomy', 12),
 362: ('anatomy', 15),
 370: ('anatomy', 4),
 416: ('anatomy', 10),
 418: ('anatomy', 10),
 420: ('anatomy', 10),
 426: ('anatomy', 12),
 427: ('anatomy', 12),
 438: ('anatomy', 14),
 455: ('anatomy', 10),
 461: ('anatomy', 7),
 464: ('anatomy', 12),
 486: ('pharma', 4),
 501: ('pharma', 4),
 512: ('pharma', 4),
 514: ('pharma', 4),
 534: ('pharma', 5),
 536: ('pharma', 4),
 552: ('physiology', 11),
 595: ('physiology', 10),
 628: ('physiology', 17),
 650: ('parasitology', 2),
 651: ('microbiology', 1),
 652: ('microbiology', 1),
 694: ('microbiology', 1),
 695: ('microbiology', 1),
 696: ('microbiology', 1),
 698: ('microbiology', 1),
 699: ('microbiology', 1),
 730: ('microbiology', 3),
 741: ('histology', 6),
 748: ('histology', 10),
 763: ('histology', 8),
 770: ('histology', 6),
 771: ('histology', 6),
 772: ('histology', 6),
 783: ('histology', 5),
 891: ('anatomy', 14),
 893: ('biochem', 2),
 907: ('pathology', 11),
 919: ('parasitology', 2),
 929: ('pathology', 7),
 940: ('biochem', 2),
 967: ('histology', 6),
 1007: ('pharma', 6)}

PATCH_SOURCE_GUARDS: dict[int, str] = {9: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | Q10 | p.4',
 18: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P9 | p.6',
 19: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P10 | p.6',
 23: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P14 | p.6',
 25: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P16 | p.7',
 28: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P19 | p.7',
 36: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P27 | p.9',
 38: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P29 | p.9',
 43: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P34 | p.10',
 45: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P36 | p.10',
 46: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P37 | p.10',
 54: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P45 | p.12',
 56: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P47 | p.12',
 57: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P48 | p.12',
 66: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P57 | p.14',
 68: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P59 | p.14',
 73: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P64 | p.15',
 81: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P72 | p.16',
 88: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P79 | p.17',
 89: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P80 | p.17',
 93: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P84 | p.18',
 97: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P88 | p.19',
 102: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P93 | p.20',
 106: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P97 | p.20',
 109: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P100 | p.21',
 115: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P106 | p.22',
 119: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P110 | p.22',
 121: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P112 | p.23',
 126: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P117 | p.24',
 129: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | P120 | p.24',
 132: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | PE1 | p.25',
 134: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | PE3 | p.25',
 137: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | PE6 | p.25',
 138: 'FINAL_UROGENITAL_1.pdf | Pathology Essays | PE7 | p.26',
 147: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q6 | p.27',
 152: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q11 | p.28',
 177: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q36 | p.32',
 181: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q40 | p.33',
 189: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q48 | p.34',
 200: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q59 | p.36',
 208: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q67 | p.38',
 226: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q85 | p.41',
 227: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q86 | p.41',
 231: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q90 | p.41',
 237: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q96 | p.42',
 248: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q107 | p.44',
 258: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q117 | p.46',
 259: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q118 | p.46',
 263: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q122 | p.47',
 288: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q147 | p.51',
 295: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q154 | p.52',
 297: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q156 | p.52',
 298: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q157 | p.53',
 305: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q164 | p.54',
 312: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q171 | p.55',
 329: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q188 | p.58',
 337: 'FINAL_UROGENITAL_1.pdf | Pathology MCQs | Q196 | p.59',
 349: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | Q7 | p.62',
 353: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC1 | p.62',
 354: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC2 | p.62',
 355: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC3 | p.63',
 356: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC4 | p.63',
 357: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC5 | p.63',
 358: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC6 | p.63',
 359: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC7 | p.63',
 360: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC8 | p.63',
 361: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC9 | p.64',
 362: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AC10 | p.64',
 370: 'FINAL_UROGENITAL_1.pdf | Anatomy Essays | AE8 | p.65',
 407: 'FINAL_UROGENITAL_1.pdf | Anatomy MCQs | Q37 | p.72',
 418: 'FINAL_UROGENITAL_1.pdf | Anatomy MCQs | Q48 | p.73',
 439: 'FINAL_UROGENITAL_1.pdf | Anatomy MCQs | Q69 | p.77',
 444: 'FINAL_UROGENITAL_1.pdf | Anatomy MCQs | Q74 | p.78',
 447: 'FINAL_UROGENITAL_1.pdf | Anatomy MCQs | Q77 | p.78',
 466: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | Q2 | p.82',
 470: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC1 | p.82',
 471: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC2 | p.83',
 472: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC3 | p.83',
 473: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC4 | p.83',
 474: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC5 | p.83',
 475: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC6 | p.83',
 476: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC7 | p.83',
 477: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC8 | p.84',
 478: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC9 | p.84',
 479: 'FINAL_UROGENITAL_1.pdf | Pharmacology Essays | PhC10 | p.84',
 489: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q4 | p.86',
 494: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q9 | p.87',
 497: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q12 | p.87',
 501: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q16 | p.88',
 505: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q20 | p.89',
 508: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q23 | p.89',
 510: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q25 | p.90',
 514: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q29 | p.90',
 516: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q31 | p.91',
 518: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q33 | p.91',
 524: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q39 | p.92',
 525: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q40 | p.92',
 526: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q41 | p.92',
 527: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q42 | p.92',
 531: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q46 | p.93',
 534: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q49 | p.94',
 535: 'FINAL_UROGENITAL_1.pdf | Pharmacology MCQs | Q50 | p.94',
 554: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | Q4 | p.97',
 560: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC1 | p.98',
 561: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC2 | p.98',
 562: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC3 | p.98',
 563: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC4 | p.99',
 564: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC5 | p.99',
 565: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC6 | p.99',
 566: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC7 | p.99',
 567: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC8 | p.99',
 568: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC9 | p.99',
 569: 'FINAL_UROGENITAL_1.pdf | Physiology Essays | PyC10 | p.100',
 600: 'FINAL_UROGENITAL_1.pdf | Physiology MCQs | Q25 | p.106',
 602: 'FINAL_UROGENITAL_1.pdf | Physiology MCQs | Q27 | p.106',
 609: 'FINAL_UROGENITAL_1.pdf | Physiology MCQs | Q34 | p.107',
 615: 'FINAL_UROGENITAL_1.pdf | Physiology MCQs | Q40 | p.108',
 619: 'FINAL_UROGENITAL_1.pdf | Physiology MCQs | Q44 | p.109',
 620: 'FINAL_UROGENITAL_1.pdf | Physiology MCQs | Q45 | p.109',
 629: 'FINAL_UROGENITAL_1.pdf | Physiology MCQs | Q54 | p.110',
 630: 'FINAL_UROGENITAL_1.pdf | Physiology MCQs | Q55 | p.111',
 631: 'FINAL_UROGENITAL_1.pdf | Physiology MCQs | Q56 | p.111',
 652: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi2 | p.115',
 654: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi4 | p.115',
 655: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi5 | p.115',
 656: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi6 | p.116',
 657: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi7 | p.116',
 662: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi12 | p.117',
 663: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi13 | p.117',
 664: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi14 | p.117',
 665: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi15 | p.117',
 666: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | Mi16 | p.117',
 674: 'FINAL_UROGENITAL_1.pdf | Microbiology Essays | MiE6 | p.119',
 681: 'FINAL_UROGENITAL_1.pdf | Microbiology MCQs | Q7 | p.121',
 682: 'FINAL_UROGENITAL_1.pdf | Microbiology MCQs | Q8 | p.121',
 685: 'FINAL_UROGENITAL_1.pdf | Microbiology MCQs | Q11 | p.121',
 699: 'FINAL_UROGENITAL_1.pdf | Microbiology MCQs | Q25 | p.124',
 706: 'FINAL_UROGENITAL_1.pdf | Microbiology MCQs | Q32 | p.125',
 711: 'FINAL_UROGENITAL_1.pdf | Microbiology MCQs | Q37 | p.126',
 714: 'FINAL_UROGENITAL_1.pdf | Microbiology MCQs | Q40 | p.126',
 716: 'FINAL_UROGENITAL_1.pdf | Microbiology MCQs | Q42 | p.126',
 736: 'FINAL_UROGENITAL_1.pdf | Histology Essays | Q2 | p.130',
 739: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC1 | p.130',
 740: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC2 | p.130',
 741: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC3 | p.131',
 742: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC4 | p.131',
 743: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC5 | p.131',
 744: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC6 | p.131',
 745: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC7 | p.131',
 746: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC8 | p.131',
 747: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC9 | p.132',
 748: 'FINAL_UROGENITAL_1.pdf | Histology Essays | HC10 | p.132',
 762: 'FINAL_UROGENITAL_1.pdf | Histology MCQs | Q9 | p.135',
 766: 'FINAL_UROGENITAL_1.pdf | Histology MCQs | Q13 | p.136',
 780: 'FINAL_UROGENITAL_1.pdf | Histology MCQs | Q27 | p.138',
 784: 'FINAL_UROGENITAL_1.pdf | Histology MCQs | Q31 | p.139',
 790: 'FINAL_UROGENITAL_1.pdf | Histology MCQs | Q37 | p.140',
 796: 'FINAL_UROGENITAL_1.pdf | Histology MCQs | Q43 | p.141',
 797: 'FINAL_UROGENITAL_1.pdf | Histology MCQs | Q44 | p.141',
 816: 'FINAL_UROGENITAL_1.pdf | Parasitology Essays | TV1 | p.145',
 817: 'FINAL_UROGENITAL_1.pdf | Parasitology Essays | TV2 | p.145',
 818: 'FINAL_UROGENITAL_1.pdf | Parasitology Essays | TV3 | p.145',
 819: 'FINAL_UROGENITAL_1.pdf | Parasitology Essays | TV4 | p.145',
 820: 'FINAL_UROGENITAL_1.pdf | Parasitology Essays | TV5 | p.145',
 826: 'FINAL_UROGENITAL_1.pdf | Parasitology MCQs | Q6 | p.147',
 828: 'FINAL_UROGENITAL_1.pdf | Parasitology MCQs | Q8 | p.147',
 829: 'FINAL_UROGENITAL_1.pdf | Parasitology MCQs | Q9 | p.147',
 830: 'FINAL_UROGENITAL_1.pdf | Parasitology MCQs | Q10 | p.147',
 833: 'FINAL_UROGENITAL_1.pdf | Parasitology MCQs | Q13 | p.148',
 836: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q1 | p.149',
 840: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q5 | p.149',
 841: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q6 | p.149',
 845: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q10 | p.150',
 847: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q12 | p.150',
 849: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q14 | p.151',
 850: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q15 | p.151',
 853: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q18 | p.151',
 855: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q20 | p.152',
 862: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q27 | p.153',
 866: 'FINAL_UROGENITAL_1.pdf | Clinical MCQs | Q31 | p.154',
 868: 'FINAL_UROGENITAL_1.pdf | Predicted Pool Essays | P2 | p.173',
 877: 'FINAL_UROGENITAL_1.pdf | Predicted Pool MCQs | M3 | p.164',
 886: 'FINAL_UROGENITAL_1.pdf | Predicted Pool MCQs | M12 | p.165',
 889: 'FINAL_UROGENITAL_1.pdf | Predicted Pool MCQs | M15 | p.166',
 891: 'FINAL_UROGENITAL_1.pdf | Predicted Pool MCQs | M17 | p.166',
 893: 'FINAL_UROGENITAL_1.pdf | Predicted Pool MCQs | M19 | p.167',
 914: 'FINAL_UROGENITAL_1.pdf | Predicted Pool MCQs | M40 | p.170',
 925: 'FINAL_UROGENITAL_1.pdf | Official PYQ Cases | Case 1 | p.155',
 927: 'FINAL_UROGENITAL_1.pdf | Official PYQ Cases | Case 3 | p.156',
 929: 'FINAL_UROGENITAL_1.pdf | Official PYQ Cases | Case 5 | p.157',
 930: 'FINAL_UROGENITAL_1.pdf | Official PYQ Cases | Case 6 | p.158',
 931: 'FINAL_UROGENITAL_1.pdf | Official PYQ Cases | Case 7 | p.158',
 932: 'FINAL_UROGENITAL_1.pdf | Official PYQ Cases | Case 8 | p.158',
 933: 'FINAL_UROGENITAL_1.pdf | Predicted Cases | P-Case 1 | p.159',
 934: 'FINAL_UROGENITAL_1.pdf | Predicted Cases | P-Case 3 | p.159',
 937: 'FINAL_UROGENITAL_1.pdf | Predicted Cases | P-Case 6 | p.161',
 938: 'FINAL_UROGENITAL_1.pdf | Predicted Cases | P-Case 7 | p.161',
 940: 'FINAL_UROGENITAL_1.pdf | Predicted Cases | P-Case 10 | p.162',
 941: 'FINAL_UROGENITAL_1.pdf | Predicted Cases | P-Case 9 (Genital) | p.163',
 942: 'FINAL_UROGENITAL_1.pdf | Predicted Cases | P-Case 10 (Genital) | p.163',
 944: 'FINAL_UROGENITAL_1.pdf | Mock Form A Essays | FormA-E1 | p.177',
 954: 'FINAL_UROGENITAL_1.pdf | Mock Form A Essays | FormA-E4 | p.177',
 973: 'FINAL_UROGENITAL_1.pdf | Mock Form B Essays | FormB-E1 | p.180',
 975: 'FINAL_UROGENITAL_1.pdf | Mock Form B Essays | FormB-E3 | p.180',
 976: 'FINAL_UROGENITAL_1.pdf | Mock Form B Essays | FormB-E1 | p.180',
 982: 'FINAL_UROGENITAL_1.pdf | Mock Form B Essays | FormB-E2 | p.180',
 1002: 'FINAL_UROGENITAL_1.pdf | Mock Form C Essays | FormC-E2 | p.183',
 1003: 'FINAL_UROGENITAL_1.pdf | Mock Form C Essays | FormC-E3 | p.183',
 1005: 'FINAL_UROGENITAL_1.pdf | Mock Form C Essays | FormC-E2 | p.183',
 1007: 'FINAL_UROGENITAL_1.pdf | Mock Form C Essays | FormC-E1 | p.183',
 1009: 'FINAL_UROGENITAL_1.pdf | Mock Form C Essays | FormC-E3 | p.183',
 1011: 'FINAL_UROGENITAL_1.pdf | Mock Form C Essays | FormC-E2 | p.183',
 1015: 'FINAL_UROGENITAL_1.pdf | Mock Form C Essays | FormC-E6 | p.183',
 1029: 'FINAL_UROGENITAL_1.pdf | Mock Form C MCQs | C-M14 | p.183'}

MEDICAL_PATCHES: dict[int, dict[str, Any]] = {9: {'modelAnswer': '4 hallmark microscopic features of fibrocystic change: (1) Cyst formation (blue-dome '
                    'cysts) with apocrine metaplasia, (2) Stromal fibrosis (with scattered lymphocytes), (3) '
                    'Adenosis (sclerosing adenosis mimics carcinoma but preserves myoepithelial layer), (4) '
                    'Ductal epithelial hyperplasia (± atypia — atypical hyperplasia increases breast cancer '
                    'risk).'},
 18: {'modelAnswer': 'Risk factors: cryptorchidism (most important), prior contralateral germ cell tumor, '
                     'family history, disorders of sex development/gonadal dysgenesis, and Klinefelter '
                     'syndrome (mediastinal GCTs).\n'
                     'Precursor & genetic findings (not risk factors): GCNIS (formerly ITGCN) and '
                     'isochromosome 12p — i(12p).',
      'note': 'Separated GCNIS/i(12p) from risk factors and added key clinical risks.'},
 19: {'modelAnswer': 'Mature teratoma in prepubertal children (postpubertal mature teratomas behave as '
                     'malignant; note non-germ-cell sex cord–stromal tumors such as Leydig/Sertoli tumors '
                     'are mostly benign).',
      'note': 'Narrowed overbroad stem to germ cell tumors.',
      'text': 'All testicular germ cell tumors are malignant except...'},
 23: {'modelAnswer': 'Pure seminoma: never elevates AFP (~10–15% mildly ↑ β-hCG). Yolk sac tumor: markedly ↑ '
                     'AFP. Choriocarcinoma: markedly ↑ β-hCG. Pure teratoma: negative. Embryonal carcinoma: '
                     'usually negative or mildly ↑ AFP/β-hCG. LDH correlates with overall germ cell tumor '
                     'burden.',
      'note': 'Added embryonal mild marker elevation, LDH, and seminoma AFP rule.'},
 25: {'modelAnswer': 'Leydig cell tumor: secretes androgens (and/or estrogens → gynecomastia in adults, '
                     'precocious puberty in boys). Sertoli cell tumor: usually hormonally silent (rarely '
                     'secretes estrogen or androgen).',
      'note': 'Nuanced Leydig and Sertoli hormone production.'},
 28: {'modelAnswer': 'Transition zone (periurethral region; median & lateral lobes) hyperplasia driven by '
                     'dihydrotestosterone (DHT), produced from testosterone by prostatic stromal '
                     '5α-reductase (type II); stromal growth factors induce nodular epithelial & stromal '
                     'proliferation causing urethral compression.',
      'note': 'Fixed BPH zone to transition zone (not central zone).'},
 36: {'modelAnswer': 'Androgen deprivation therapy (ADT): surgical orchiectomy or medical castration with '
                     'GnRH agonists (with initial antiandrogen flare blockade) or GnRH antagonists, plus AR '
                     'antagonists/CYP17A1 inhibitors. (Historic estrogen therapy is obsolete due to '
                     'thromboembolic risk.)'},
 38: {'modelAnswer': 'PSA (prostate-specific antigen): primary serum marker for screening/monitoring '
                     'response & recurrence. Prostatic acid phosphatase (PAP): legacy/obsolete marker. '
                     'Alkaline phosphatase: non-specific marker of osteoblastic bone turnover (also elevated '
                     'in liver disease).',
      'note': 'Clarified PAP legacy status and non-specific ALP.'},
 43: {'modelAnswer': 'High-risk HPV (especially HPV-16, also 18, 31, 33) — usual/warty/basaloid VIN; or '
                     'differentiated VIN (chronic lichen sclerosus, HPV-independent, TP53).'},
 45: {'modelAnswer': 'Disturbed vaginal flora — loss of Lactobacilli (Döderlein bacilli) replaced by '
                     'Gardnerella vaginalis & anaerobes (bacterial vaginosis), causing elevated pH (>4.5) '
                     'and fishy amine odor.'},
 46: {'modelAnswer': 'Embryonal rhabdomyosarcoma beneath intact stratified squamous vaginal epithelium '
                     "showing a dense subepithelial 'cambium layer' of malignant rhabdomyoblasts, loose "
                     "myxomatous stroma, and eosinophilic 'strap cells' with cross-striations.",
      'note': 'Added cambium layer and strap cells.'},
 54: {'modelAnswer': 'Pelvic: ovaries (chocolate cyst/endometrioma), uterosacral ligaments, pouch of '
                     'Douglas, fallopian tubes, uterine serosa.\n'
                     'Extrapelvic: bowel/appendix, bladder, surgical scars (e.g. C-section), umbilicus, and '
                     'rarely pleura/lung.'},
 56: {'modelAnswer': 'Unopposed estrogen exposure: chronic anovulation (PCOS, persistent Graafian follicle), '
                     'exogenous estrogen / tamoxifen, estrogen-secreting ovarian tumors (granulosa-theca '
                     'cell tumors), and obesity (peripheral adipose aromatization).',
      'note': 'Moved PCOS from ovarian tumors to chronic anovulation; specified exogenous '
              'estrogen/tamoxifen.'},
 57: {'modelAnswer': 'Modern WHO 2-tier system: (1) Hyperplasia without atypia (↑ gland-to-stroma ratio, '
                     'dilated/crowded glands, low ~1–3% progression). (2) Atypical hyperplasia / EIN '
                     '(back-to-back glands + cytologic atypia: enlarged rounded nuclei, loss of polarity, '
                     'prominent nucleoli; ~25–30% cancer risk).'},
 66: {'modelAnswer': 'Anovulation / precocious puberty; always rule out organic causes including vaginal '
                     'foreign body, vulvovaginitis, trauma, or sarcoma botryoides.'},
 68: {'modelAnswer': '85–90%: single sperm fertilizing an empty ovum with duplication of paternal '
                     'chromosomes (46,XX diploid). 10–15%: dispermy fertilizing an empty ovum (46,XX or '
                     '46,XY diploid). All chromosomes are paternally derived (androgenetic).',
      'note': 'Fixed complete mole fertilization percentages and 46,XY dispermy.'},
 73: {'modelAnswer': 'Complete mole penetrating the myometrium (and potentially perforating the uterine '
                     'wall). It may occasionally embolize/metastasize to the lungs or vagina (hydropic villi '
                     'persist, unlike choriocarcinoma), causes bleeding, rupture, and persistently high '
                     'β-hCG, and carries a far better prognosis/chemo-response than choriocarcinoma.',
      'note': 'Fixed invasive mole metastasis claim (can metastasize to lungs/vagina with persistent '
              'villi).'},
 81: {'modelAnswer': 'Serous tubal intraepithelial carcinoma (STIC) arising in the distal fallopian tube '
                     'fimbriae (precursor to many high-grade serous ovarian carcinomas, not itself '
                     'invasive).'},
 88: {'modelAnswer': 'Enlarged ovaries with thickened gray-white capsule/cortex, multiple subcapsular '
                     'follicular cysts with hyperplastic luteinized theca interna, and rare/absent corpora '
                     'lutea or corpora albicantia (due to oligo-/anovulation).'},
 89: {'modelAnswer': 'Anovulation, oligomenorrhea/amenorrhea, infertility, hirsutism, acne, obesity/insulin '
                     'resistance, and enlarged polycystic ovaries (historically termed Stein–Leventhal '
                     'syndrome).',
      'note': 'Removed synonym from manifestations list and added classic features.'},
 93: {'modelAnswer': 'Granulosa cell tumor, thecoma, fibroma, fibrothecoma, and Sertoli–Leydig cell tumor.'},
 97: {'modelAnswer': 'Smooth-walled unilocular/multilocular thin-walled cyst filled with clear watery serous '
                     'fluid, lined by simple cuboidal-to-columnar ciliated epithelium without complex '
                     'papillae or invasion (florid papillae suggest borderline or malignant disease).'},
 102: {'modelAnswer': 'Abundant intracytoplasmic lipid droplets within steroid-producing/luteinized stromal '
                      'cells.'},
 106: {'modelAnswer': 'Mucinous cystadenoma/cystadenocarcinoma (note: pseudomyxoma peritonei most commonly '
                      'originates from an appendiceal mucinous neoplasm, rarely from primary ovarian '
                      'mucinous tumors).'},
 109: {'modelAnswer': 'Premenstrual cyclic breast pain/tenderness (mastalgia), bilateral lumpy/nodular '
                      'breasts (especially upper outer quadrants), and occasional serous/greenish nipple '
                      'discharge (bloody discharge requires excluding intraductal papilloma or carcinoma).',
       'note': 'Added cyclic mastalgia and qualified nipple discharge.'},
 115: {'modelAnswer': 'Estrogen-sensitive stromal fibroblasts secrete growth factors (paracrine signaling) '
                      'that stimulate benign proliferation of both fibrous stroma and ductal epithelium '
                      '(biphasic fibroepithelial tumor).'},
 119: {'note': 'Resolved conflict with CH5-PATH-4074 (leiomyoma = most common tumor overall).',
       'text': 'Most common non-skin malignant tumor (cancer) in females worldwide.'},
 121: {'modelAnswer': 'Age >50, family history, BRCA1/BRCA2 germline mutations, early menarche (<12)/late '
                      'menopause (>55), nulliparity/late 1st pregnancy, proliferative breast disease '
                      '(especially atypical hyperplasia), ionizing radiation, prolonged exogenous '
                      'estrogen/postmenopausal HRT (small transient effect with OCPs), and obesity.',
       'note': "Replaced 'benign disease' with proliferative disease/atypical hyperplasia, added BRCA1/2, "
               'clarified HRT.'},
 126: {'modelAnswer': 'Both ipsilateral and contralateral breasts (bilateral increased risk ~8–10×).',
       'note': 'Clarified LCIS increases risk in both breasts.'},
 129: {'modelAnswer': 'ER/PR+: ~70–80% (most IDC & ILC). HER2+: ~15–20% (modern ASCO/CAP range; older texts '
                      'quote up to ~30%). Medullary carcinoma: typically triple-negative (ER−/PR−/HER2−).',
       'note': 'Updated HER2+ prevalence to ~15–20% and softened medullary absolute.'},
 132: {'modelAnswer': 'Bowen disease: shaft/scrotum, solitary gray-white plaque, high-risk HPV-16, ~10% '
                      'progress to invasive SCC.\n'
                      'Erythroplasia of Queyrat: glans/inner prepuce, velvety red plaque, high-risk HPV-16, '
                      'higher risk of invasive SCC.\n'
                      'Bowenoid papulosis: shaft/glans in younger sexually active adults, multiple red-brown '
                      'papules, high-risk HPV-16, virtually never progresses to invasive SCC.',
       'note': 'Added HPV-16 link to Bowen disease and Erythroplasia of Queyrat.'},
 134: {'modelAnswer': 'Gleason grading adds the primary (most prevalent) + secondary pattern scores (each '
                      '1–5; theoretical sum 2–10, clinically reported 6–10 today; grouped into Grade Groups '
                      '1–5).'},
 137: {'modelAnswer': '4 major epithelial types: (1) Serous (most common, psammoma bodies), (2) Mucinous '
                      '(large multilocular; pseudomyxoma peritonei is usually appendiceal primary), (3) '
                      'Endometrioid (endometrial-like glands), (4) Clear cell (hobnail cells). (Also note '
                      'transitional/Brenner tumor.)'},
 138: {'modelAnswer': 'Luminal A (ER+/PR+, HER2−, low Ki-67 — best prognosis, endocrine therapy).\n'
                      'Luminal B (ER+/PR+, ± HER2+, high Ki-67 — intermediate/worse prognosis than A).\n'
                      'HER2-enriched (ER−/PR−/HER2+ — aggressive baseline prognosis, markedly improved with '
                      'anti-HER2/trastuzumab therapy).\n'
                      'Triple-negative / Basal-like (ER−/PR−/HER2− — worst prognosis, BRCA1 link, '
                      'chemotherapy).',
       'note': 'Added HER2+ baseline vs targeted-therapy prognosis.'},
 147: {'explanation': "Adenomyosis was historically called 'internal endometriosis', though modern pathology "
                      'classifies adenomyosis and endometriosis as distinct entities.',
       'note': 'Updated adenomyosis wording to reflect modern classification.',
       'text': 'Adenomyosis (endometrial glands & stroma within myometrium) was historically termed '
               "'internal ___':"},
 152: {'note': "Removed '(no lymphadenopathy)' giveaway parenthetical.",
       'options': ['Lymph node metastasis', 'Keratin pearls', 'Apocrine metaplasia', 'Signet-ring cells']},
 177: {'explanation': 'Chronic prostatitis/chronic pelvic pain syndrome (CPPS) is the most common type — '
                      'includes inflammatory (IIIA, ↑ WBCs) and non-inflammatory (IIIB, normal WBCs) '
                      'subtypes.'},
 181: {'explanation': 'PSA is the primary serum marker for screening and monitoring prostate cancer; PAP is '
                      'largely obsolete and ALP is a non-specific marker of osteoblastic bone metastases.',
       'note': 'Clarified PSA/PAP/ALP nuance.'},
 189: {'explanation': 'Rapid enlargement of a uterine leiomyoma in pregnancy outstrips blood supply, causing '
                      'hemorrhagic infarction — red (carneous) degeneration (necrobiosis).'},
 200: {'note': 'Keep intact.'},
 208: {'explanation': 'High-grade PIN has an intact basement membrane (precursor lesion); management is '
                      'typically close PSA monitoring with repeat biopsy if PSA rises or lesions are '
                      'multifocal.',
       'note': 'Removed memo leak and refined HGPIN follow-up.'},
 226: {'explanation': 'Classic seminoma is exquisitely radiosensitive. (Mildly elevated β-hCG can occur in '
                      '~10–15% of cases, while AFP is always normal.)'},
 227: {'correctIndex': 2,
       'explanation': 'Gonococcal infection can ascend to cause urethral stricture, prostatitis, '
                      'epididymitis (and contiguous epididymo-orchitis), seminal vesiculitis, and ascending '
                      'urinary infection. Varicocele is a dilated pampiniform venous plexus — not a '
                      'complication of gonorrhea.',
       'note': "Replaced ambiguous 'Orchitis' distractor with 'Varicocele' and removed memo reference.",
       'options': ['Urethral stricture', 'Epididymitis', 'Varicocele', 'Prostatitis', 'Cystitis']},
 231: {'explanation': 'Biopsy showing exclusively Sertoli cells with complete absence of germ cells defines '
                      'Sertoli-cell-only syndrome (germ cell aplasia), presenting with non-obstructive '
                      'azoospermia and infertility (testes are typically small/atrophic, occasionally '
                      'normal-sized in focal forms).',
       'text': '25yo man, small/atrophic descended testes, biopsy shows ONLY Sertoli cells with complete '
               'absence of germ cells. Diagnosis?'},
 237: {'explanation': 'In a post-pubertal adult (38yo) with a unilateral undescended (inguinal) testis and a '
                      'normal contralateral scrotal testis, orchiectomy (removing the cryptorchid testis) is '
                      'recommended due to high germ cell tumor risk and negligible spermatogenic benefit '
                      'from orchiopexy.',
       'note': 'Removed meta-commentary from Q96 explanation while preserving corrected key [2].'},
 248: {'correctIndex': 4,
       'explanation': 'Koilocytosis (perinuclear cytoplasmic halo with enlarged, hyperchromatic '
                      "'raisinoid' nuclei) on a cervical Pap smear is the pathognomonic cytopathic "
                      'effect of HPV infection.',
       'note': 'Moved cervical Pap-smear koilocytosis to pathology L10 and replaced unrelated legacy distractors.',
       'options': ['Candida albicans',
                   'Trichomonas vaginalis',
                   'Gardnerella vaginalis',
                   'Treponema pallidum',
                   'Human papillomavirus (HPV)'],
       'text': 'Koilocytosis (perinuclear halo with raisinoid hyperchromatic nuclei) on Pap smear indicates '
               'infection with:'},
 258: {'explanation': 'Late age at first full-term birth and nulliparity prolong unopposed estrogen exposure '
                      'and increase breast carcinoma risk.',
       'note': 'Removed memo leak.'},
 259: {'explanation': 'BRCA1 and BRCA2 are tumor-suppressor genes essential for homologous-recombination DNA '
                      'double-strand break repair.',
       'note': 'Removed memo leak.'},
 263: {'note': "Fixed '(Crebriform)' typo.", 'options': ['Solid', 'Micropapillary', 'Cribriform', 'Comedo']},
 288: {'explanation': 'Atypical ductal epithelial cells confined within an intact basement membrane (no '
                      'stromal invasion) define ductal carcinoma in situ (DCIS), classically producing '
                      'mammographic microcalcifications.'},
 295: {'explanation': 'Small, uniform, discohesive (E-cadherin−) neoplastic cells filling and distending '
                      'acini without basement-membrane invasion define classic lobular carcinoma in situ '
                      '(LCIS), typically an incidental finding.'},
 297: {'explanation': 'Male breast cancer presents at a later stage due to minimal breast tissue and delayed '
                      'recognition; stage-for-stage survival is similar to female breast cancer.'},
 298: {'explanation': 'Luminal B breast carcinoma is ER+/PR+ with higher grade/Ki-67 (and variable HER2 '
                      'overexpression), carrying a worse prognosis than Luminal A.'},
 305: {'explanation': 'Subareolar ductal epithelial hyperplasia with periductal stromal hyalinization/edema '
                      'in a male (e.g. triggered by digitalis/estrogenic drugs) defines gynecomastia.'},
 312: {'note': 'Removed clue leak in option [0].',
       'options': ['DCIS', 'LCIS', 'Invasive lobular carcinoma', 'Phyllodes tumor']},
 329: {'note': "Removed 'urethral/' (male urethral SCC favors bulbomembranous urethra).",
       'text': 'Most common site of primary penile squamous cell carcinoma:'},
 337: {'explanation': 'Gleason score sums primary + secondary patterns (theoretical range 2–10; scores 6–10 '
                      'reported clinically today, grouped into ISUP Grade Groups 1–5).'},
 349: {'modelAnswer': "Because Colles' fascia attaches posteriorly to the posterior border of the perineal "
                      "membrane and laterally to the ischiopubic rami (while Scarpa's fascia on the "
                      'abdominal wall fuses with the fascia lata of the thigh below the inguinal ligament), '
                      'urine cannot enter the thighs or anal triangle and tracks upward into the anterior '
                      'abdominal wall.'},
 353: {'modelAnswer': 'Injury to the pubovaginalis (sphincter vaginae) fibers of levator ani + perineal body '
                      "+ Mackenrodt's (transverse cervical/cardinal) ligaments (main uterine support) "
                      'predisposes to retroversion/retroflexion (RVF) alignment and prolapse.',
       'text': 'Case 1 — Post-Partum Uterine Prolapse: A 62-year-old multiparous woman presents with uterine '
               'prolapse after years of straining and difficult vaginal deliveries. Pelvic exam shows laxity '
               'of the central tendon of the perineum. Explain the anatomical structures injured.'},
 354: {'text': 'Case 2 — Hysterectomy Ureteric Injury: During a radical hysterectomy, severe arterial '
               'bleeding occurs 2 cm lateral to the supravaginal cervix and is clamped blindly. Explain '
               'which vital structure is endangered and its anatomical relation.'},
 355: {'modelAnswer': 'An ischiorectal abscess spreads easily in the loose fat of the fossa and can open '
                      'inferiorly through the perianal skin (base of the fossa) and medially into the anal '
                      'canal, forming an anal fistula.',
       'text': 'Case 3 — Ischiorectal Abscess → Fistula: A patient develops a painful swelling beside the '
               'anus that drains purulent fluid both onto the perianal skin and into the anal canal. Explain '
               'the anatomical basis of this fistula.'},
 356: {'text': 'Case 4 — Pudendal Nerve Block Landmark: An obstetrician performs a transvaginal pudendal '
               'nerve block to anesthetize the lower vagina, vulva, and perineum during delivery. State the '
               'target bony landmark and nerve course.'},
 357: {'text': 'Case 5 — Ruptured Bulbar Urethra Extravasation: A man suffers a straddle injury tearing the '
               'spongy urethra beneath the perineal membrane. Explain where urine and blood extravasate and '
               'why.'},
 358: {'text': "Case 6 — Left-Sided Varicocele: A 22-year-old man presents with a 'bag of worms' swelling on "
               'the left side of the scrotum that worsens on standing. Explain why varicocele predominates '
               'on the left side.'},
 359: {'text': 'Case 7 — Prostate Cancer Back Pain: A 68-year-old man has a hard nodule on the posterior '
               'prostate surface on DRE and new lumbar vertebral lytic/blastic metastases. Explain the '
               'anatomical site and venous route of vertebral spread.'},
 360: {'text': 'Case 8 — Breast Medial Quadrant Spread: A patient has a carcinoma in the medial quadrant of '
               'her right breast. Describe its primary lymphatic drainage pathway and contrast with overall '
               'breast drainage.'},
 361: {'text': 'Case 9 — Cryptorchidism & Malignancy: A full-term infant has an empty right hemiscrotum at 4 '
               'months; the testis is palpable in the inguinal canal and cannot be pulled down. State the '
               'diagnosis, incidence, and management rationale.'},
 362: {'modelAnswer': 'Imperforate hymen (failure of canalization of the hymenal membrane / inferior end of '
                      'the vaginal plate) leading to retention of menstrual blood in the vagina '
                      '(hematocolpos).',
       'text': 'Case 10 — Primary Amenorrhea & Cyclic Pain: A 15-year-old girl presents with cyclic lower '
               'abdominal pain, absent menarche, and a bulging bluish vaginal membrane. State the diagnosis, '
               'embryologic cause, and resultant blood collection.'},
 370: {'modelAnswer': '1. Preprostatic (intramural): internal urethral sphincter.\n'
                      '2. Prostatic: widest & most dilatable, verumontanum, ejaculatory ducts.\n'
                      '3. Membranous: shortest, least dilatable, deep pouch, external sphincter.\n'
                      "4. Spongy (penile): longest, includes proximal bulbar dilation (Cowper's gland "
                      'openings) & distal fossa navicularis.'},
 407: {'explanation': 'An abnormal/aberrant obturator artery arising from the pubic branch of the inferior '
                      'epigastric occurs in ~20–30% of individuals (replacing the normal artery in ~10–20%; '
                      'clinically important during femoral hernia repair).'},
 418: {'correctIndex': 0,
       'explanation': 'The visceral layer of the tunica vaginalis covers the testis except posteriorly where '
                      'blood vessels, nerves, and the epididymis attach. (The tunica albuginea is complete '
                      'and thickens posteriorly into the mediastinum testis.)',
       'options': ['Tunica vaginalis (visceral layer)',
                   'Tunica albuginea',
                   'Tunica vasculosa',
                   'Internal spermatic fascia']},
 439: {'text': 'What is the approximate incidence of cryptorchidism (undescended testis) in PREMATURE '
               'infants?'},
 444: {'explanation': "Caudal UG sinus buds → bulbourethral (Cowper's) in males & Bartholin's in females. "
                      "Cranial buds → prostate in males & paraurethral (Skene's) glands in females."},
 447: {'explanation': 'Scrotal skin and penile skin drain to superficial inguinal nodes. (Note: the glans '
                      'penis drains to deep inguinal nodes.)',
       'text': 'Lymph from scrotal skin and distal penile SKIN drains primarily to which lymph node group?'},
 466: {'modelAnswer': '1. Leuprolide (or goserelin / triptorelin — long-acting GnRH superagonist, depot '
                      'parenteral)\n'
                      '2. Degarelix (GnRH antagonist — parenteral)'},
 470: {'modelAnswer': 'NO — use a non-uroselective α₁-blocker (e.g., doxazosin as adjunct/2nd-line for HTN) '
                      'or separate 1st-line antihypertensive therapy. Tamsulosin also risks intraoperative '
                      'floppy iris syndrome (IFIS) during cataract surgery.',
       'text': 'Case 1 — BPH + Essential Hypertension: 62-year-old man with obstructive BPH symptoms '
               '(prostate 32 g) AND essential HTN. Can uroselective α₁a-blocker (Tamsulosin) treat both?'},
 471: {'modelAnswer': '5α-reductase inhibitor — finasteride (Type II) or dutasteride (Types I & II, more '
                      'complete DHT suppression). Maximal shrinkage takes 6 months (up to 6–12 mo). Avoid '
                      'for prostate cancer prevention (FDA warning: ↑ high-grade tumor risk; halves PSA — '
                      'double measured value).',
       'text': 'Case 2 — BPH + Large Prostate (65 g): 68-year-old man with obstructive symptoms and '
               'ultrasound showing a 65 g prostate. Which drug shrinks the prostate and how long until full '
               'effect?'},
 472: {'modelAnswer': 'Risk: severe/fatal hypotension (contraindicated with nitrates by any route).\n'
                      'Minimum interval: ≥48 hours after the last tadalafil dose before giving nitrates.',
       'text': 'Case 3 — Nitrate User Asking for Tadalafil: 59-year-old man on sublingual nitrates for '
               'angina asks for tadalafil. What is the risk and minimum interval?'},
 473: {'modelAnswer': 'M₃ muscarinic blockade causes detrusor flaccidity → acute urinary retention (most '
                      'serious adverse effect of antimuscarinics; ↑ risk when combined with mirabegron or in '
                      'severe bladder outlet obstruction).',
       'text': 'Case 4 — BPH + Sudden Acute Retention: 66-year-old man started on oxybutynin for urgency '
               'develops painful inability to void. Why did this occur?'},
 474: {'modelAnswer': 'Avoid enzalutamide (seizure risk). Pair leuprolide initially with bicalutamide '
                      '(prevents GnRH flare) and co-prescribe abiraterone with prednisone/prednisolone '
                      '(prevents mineralocorticoid excess).',
       'text': 'Case 5 — Prostate Cancer Patient w/ Epilepsy: 70-year-old man with hormone-sensitive '
               'prostate cancer and history of generalized seizures. Which AR blocker must be avoided?'},
 475: {'modelAnswer': 'Priapism (>4 h — urologic emergency).\n'
                      'Prevention: titrate to lowest effective dose (erection ≤1 h) and limit to max 3 '
                      'injections/week.',
       'text': 'Case 6 — Old Man on Alprostadil Injection: 64-year-old man using intracavernosal alprostadil '
               'has a painful erection for 5 hours. What is the diagnosis and prevention?'},
 476: {'modelAnswer': 'WHO MEC Category 4 absolute contraindication: age ≥35 years AND ≥15 cigarettes/day '
                      '(<15/day = Category 3) → markedly elevated risk of thromboembolism (DVT/PE, stroke, '
                      'MI) from the estrogen component.',
       'text': 'Case 7 — 38-Year-Old Smoker Requesting OCPs: 38-year-old woman who smokes 15 cigarettes/day '
               'requests combined oral contraceptives. Why is this contraindicated?'},
 477: {'modelAnswer': 'Raloxifene (bone agonist, breast/uterus antagonist — no increased endometrial cancer '
                      'risk). Contraindicated in history of VTE. Contrast tamoxifen (↑ endometrial cancer '
                      'risk).',
       'text': 'Case 8 — Breast Cancer Survivor w/ Osteoporosis: 55-year-old woman with osteoporosis wants a '
               'bone-protective SERM without uterine cancer risk. Which SERM is best and what is the key '
               'contraindication?'},
 478: {'modelAnswer': 'Mother: Ceftriaxone IM (+ azithromycin 1 g PO if Chlamydia is not excluded).\n'
                      'Neonate at birth: 0.5% erythromycin eye ointment (ophthalmia neonatorum '
                      'prophylaxis).\n'
                      'Why: Fluoroquinolones and tetracyclines (doxycycline) are contraindicated in '
                      'pregnancy.',
       'text': 'Case 9 — Pregnant Woman w/ Gonorrhea: 26-year-old pregnant woman diagnosed with '
               'uncomplicated N. gonorrhoeae cervicitis. What is the safe regimen and why?'},
 479: {'modelAnswer': 'Desensitize and treat with Penicillin G (early syphilis: 2.4 MU IM × 1 + optional 2nd '
                      'dose 1 wk later; late latent/unknown duration: 2.4 MU IM weekly × 3 doses total). Do '
                      'NOT use doxycycline in pregnancy.',
       'text': 'Case 10 — Pregnant Woman w/ Penicillin Allergy & Syphilis: 24-year-old pregnant woman has '
               'positive syphilis serology and severe penicillin allergy. What is the correct next step?'},
 489: {'text': 'Which drug gives rapid symptomatic relief in BPH (and is also approved for ED)?'},
 494: {'correctIndex': 1,
       'explanation': 'Combined OCP-associated venous thromboembolism (DVT/PE) is driven primarily by '
                      'estrogen-induced hepatic clotting factor synthesis. Note: modern RCT/cohort data '
                      '(WHI, Mørch 2017) show progestogens DO also contribute to breast cancer risk, so VTE '
                      'is the cleaner non-progestin estrogen adverse effect.',
       'options': ['Weight gain',
                   'Venous thromboembolism (DVT/PE)',
                   'Mood changes',
                   'Mild acne (androgenic progestins)'],
       'text': 'Which adverse effect of combined OCPs is driven primarily by the estrogen component '
               '(progestin-only methods avoid this major risk)?'},
 497: {'explanation': 'Unlike most α₁-blockers, silodosin requires dose adjustment (and is contraindicated '
                      'in severe) renal impairment.'},
 501: {'explanation': 'PDE-6 inhibition in the retina causes blue-tinted vision (especially sildenafil; '
                      'tadalafil causes back pain/myalgia via PDE-11). PDE-1 affects vascular smooth muscle '
                      'tone (flushing/vasodilation) and heart; PDE-3 regulates cardiac contractility.'},
 505: {'explanation': '5α-reductase inhibitors take 6 months (up to 6–12 mo) for maximal prostate shrinkage; '
                      'they halve PSA and carry an FDA warning regarding high-grade prostate cancer (avoid '
                      'for cancer prevention).'},
 508: {'explanation': 'Enzalutamide carries seizure risk (contraindicated in epilepsy). Abiraterone (CYP17A1 '
                      'inhibitor) requires prednisone/prednisolone to prevent ACTH-driven mineralocorticoid '
                      'excess (hypokalemia, HTN, fluid retention). Apalutamide is an AR antagonist (rash, '
                      'hypothyroidism, seizures) and strong CYP3A4 inducer.'},
 510: {'explanation': 'Tadalafil: onset ~30–60 min (peak ~2 h; earliest reported ~16 min with 20 mg), '
                      'duration up to 36 h, unaffected by fatty food.'},
 514: {'correctIndex': 1,
       'explanation': 'Stanozolol is a 17α-alkylated oral anabolic steroid with reduced hepatic first-pass '
                      'metabolism (carries hepatotoxicity risk). Parenteral esters such as nandrolone '
                      'decanoate and testosterone propionate are injected IM specifically to bypass '
                      'first-pass metabolism.',
       'options': ['Nandrolone decanoate (IM)',
                   'Stanozolol (oral 17α-alkylated)',
                   'Testosterone propionate (IM)',
                   'Dihydrotestosterone patch'],
       'text': 'Which 17α-alkylated oral anabolic steroid resists hepatic first-pass metabolism (unlike IM '
               'esters such as nandrolone decanoate which bypass FPM)?'},
 516: {'explanation': 'Levonorgestrel/etonogestrel subdermal implants inhibit ovulation and thicken cervical '
                      'mucus for 3–5 years.',
       'text': 'Which long-acting contraceptive option uses levonorgestrel subdermal implants?'},
 518: {'explanation': 'WHO MEC Category 4: age ≥35 years AND ≥15 cigarettes/day (<15/day = Category 3) '
                      'markedly raises thromboembolism risk.'},
 524: {'explanation': 'Bromocriptine and cabergoline are dopamine D₂ agonists that suppress prolactin '
                      'secretion and restore ovulation in hyperprolactinemia.'},
 525: {'correctIndex': 1,
       'explanation': 'Oxytocin remains 1st-line for PPH with a safer side-effect profile. '
                      'Ergometrine/methylergometrine is 2nd-line because it produces prolonged sustained '
                      'tetanic contraction, but it carries greater toxicity (hypertension, vasospasm, '
                      'stroke, MI) and is contraindicated in labor induction, IV push, and '
                      'hypertension/preeclampsia.',
       'options': ['Safe for labor induction',
                   'Produce prolonged sustained (tetanic) uterine contraction',
                   'Given IV safely',
                   'Increase milk secretion'],
       'text': 'What advantage do ergot alkaloids (methylergometrine) offer as a 2nd-line uterotonic in '
               'refractory uterine atony (versus oxytocin)?'},
 526: {'explanation': 'Ceftriaxone single IM dose (BASHH/WHO: 1 g; CDC 2021: 500 mg, or 1 g if ≥150 kg). If '
                      'severe cephalosporin allergy: IM gentamicin 240 mg + oral azithromycin 2 g single '
                      'dose (NOT azithromycin monotherapy due to macrolide resistance).'},
 527: {'explanation': 'Mother: Ceftriaxone IM (+ azithromycin 1 g PO if Chlamydia is unexcluded). Neonate at '
                      'delivery: 0.5% erythromycin eye ointment for ophthalmia neonatorum prophylaxis. '
                      'Quinolones & tetracyclines are contraindicated in pregnancy.'},
 531: {'correctIndex': 0,
       'explanation': 'CDC 2021 recommends metronidazole 500 mg PO BID × 7 days as preferred 1st-line for '
                      'women (higher cure rate than 2 g single dose; 2 g single dose is preferred for men). '
                      'Oral metronidazole is safe in ALL trimesters of pregnancy (tinidazole is avoided in '
                      'pregnancy).',
       'options': ['Metronidazole 500 mg PO BID × 7 d (women); 2 g single dose (men)',
                   'Ceftriaxone 500 mg IM single dose',
                   'Azithromycin 1 g PO single dose',
                   'Doxycycline 100 mg BID × 7 d'],
       'text': 'What is the preferred oral CDC 2021 regimen for Trichomonas vaginalis in women (vs. '
               'single-dose regimen in men)?'},
 534: {'explanation': 'CDC STI guidelines explicitly advise against podophyllin resin 10–25% in benzoin due '
                      'to variable potency and toxicity.',
       'text': 'Which topical HPV wart treatment is NO LONGER recommended under CDC STI guidelines?'},
 535: {'explanation': 'Neonatal congenital syphilis dosing: aqueous penicillin G 50,000 U/kg IV q12h × 7 '
                      'days, then q8h to complete 10 days.',
       'text': 'What is the IV aqueous crystalline penicillin G dose regimen for neonatal congenital '
               'syphilis?'},
 554: {'modelAnswer': '1. Transabdominal phase: primarily driven by INSL3 (insulin-like peptide 3; older '
                      'texts also cite MIS).\n'
                      '2. Inguinoscrotal phase: driven by androgens (testosterone/DHT) acting via the '
                      'gubernaculum.'},
 560: {'modelAnswer': 'Semen shows azoospermia; serum testosterone is normal.\n'
                      '- Spermatogonia are thermosensitive (damaged at 37°C → sterility), whereas Sertoli & '
                      'Leydig cells are thermoresistant (normal testosterone & 2° sex characteristics).\n'
                      '- Orchiopexy is recommended at 6–18 months (before 1–2 years; older sheets cited <10 '
                      'years) to preserve fertility and reduce malignancy risk.',
       'text': 'Case 1 — Bilateral Undescended Testes: A 22-year-old man presents with infertility. Both '
               'testes are palpable in the inguinal canal. His beard, deep voice, and muscle bulk are '
               'completely normal. Explain the semen/hormone findings and recommended surgical timing.'},
 561: {'modelAnswer': 'Sildenafil / vardenafil (PDE-5 inhibitors).\n'
                      '- Inhibit PDE-5 (prolonging cGMP → erection), but cross-inhibit retinal PDE-6, '
                      'causing impaired blue–green color discrimination.',
       'text': 'Case 2 — Post-Viagra Visual Complaint: A 56-year-old man taking an oral medication for '
               'erectile dysfunction reports difficulty telling blue from green. Identify the drug class and '
               'explain the mechanism of this side effect.'},
 562: {'modelAnswer': 'Primary (hypergonadotropic) hypogonadism — low serum testosterone with high FSH & '
                      'LH.\n'
                      '- Loss of testosterone before puberty prevents epiphyseal closure (via aromatase → '
                      'E2) → tall eunuchoid stature; loss of negative feedback elevates FSH/LH.',
       'text': 'Case 3 — Tall Eunuchoid Male: A 19-year-old male has sparse pubic hair, infantile genitalia, '
               'very long limbs/tall stature, high voice, and elevated FSH & LH. Identify the hormonal '
               'profile and explain the tall stature.'},
 563: {'modelAnswer': 'Day 12 from the 1st day of menstrual bleeding (or Day 9 after the end of '
                      'menstruation).\n'
                      '- Luteal phase is constant ≈ 14 days (26 − 14 = 12).'},
 564: {'modelAnswer': 'Confirms ovulation has occurred.\n'
                      '- Corpus luteum secretes progesterone, which is thermogenic (+0.3–0.5°C via '
                      'hypothalamus) and converts cervical mucus from thin alkaline to thick acidic.',
       'text': "Case 5 — Mid-Cycle Progesterone Effect: A patient's basal body temperature rises by 0.5°C on "
               'Day 15 and her cervical mucus becomes thick, scanty, and acidic. What physiological event '
               'does this confirm and why?'},
 565: {'modelAnswer': 'Precocious pseudopuberty — secondary sex characteristics appear WITHOUT HPG axis '
                      'activation or gametogenesis.\n'
                      '- Likely cause: estrogen-secreting ovarian mass (e.g., granulosa cell tumor).',
       'text': 'Case 6 — Early Breast Development Without FSH/LH: A 6-year-old girl develops breast buds and '
               'vaginal bleeding. Labs show very high estrogen with suppressed FSH & LH. State the diagnosis '
               'and likely underlying cause.'},
 566: {'modelAnswer': 'Peak hCG occurs around weeks 8–10 (up to 10–12 weeks) and then declines toward weeks '
                      '16–20.\n'
                      '- hCG appears in blood ~Day 6 / urine ~Day 14 and stimulates the chemoreceptor '
                      'trigger zone (CTZ) → morning sickness.',
       'text': 'Case 7 — Morning Sickness Timing: A pregnant woman develops severe nausea and vomiting at 7 '
               "weeks' gestation. Urine test using anti-hCG antibody is strongly positive. Explain the "
               'hormone curve causing these symptoms.'},
 567: {'modelAnswer': 'A sudden sharp drop in maternal estriol signals impaired fetal/placental viability.\n'
                      '- Estriol synthesis requires the intact fetoplacental unit (fetal adrenal DHEAS + '
                      'fetal liver 16α-hydroxylation + placental aromatase).',
       'text': 'Case 8 — Fetoplacental Monitoring: An obstetrician tracks maternal estriol levels during '
               'late pregnancy to assess fetal wellbeing. What finding raises alarm and why?'},
 568: {'modelAnswer': 'Estrogen–progesterone shift.\n'
                      '- High estrogen multiplies uterine oxytocin receptors (×100) and increases gap '
                      'junctions → coordinated uterine contractions.'},
 569: {'modelAnswer': 'High prolactin from suckling.\n'
                      '- Suckling → ↓ PIH (dopamine) → ↑ PRL (milk synthesis + suppresses GnRH/FSH/LH → '
                      'anovulation & amenorrhea). First period: ~6 wk (non-lactating) vs ~6 mo (exclusively '
                      'breastfeeding).',
       'text': 'Case 10 — Lactational Amenorrhea: A mother exclusively breastfeeding 3 months postpartum has '
               'not resumed menstruation, whereas her non-breastfeeding friend resumed at 6 weeks. Explain '
               'the hormonal mechanism.'},
 600: {'explanation': 'Testis traverses the inguinal canal around month 7 and enters the scrotum around '
                      'month 8 of gestation.'},
 602: {'correctIndex': 0,
       'explanation': 'Current AAP/AUA/EAU pediatric urology guidelines recommend orchiopexy at 6–18 months '
                      '(ideally before age 1–2 years) to preserve germ cells and reduce malignancy risk. '
                      '(Older lecture sheets sometimes cited <10 years.)'},
 609: {'explanation': '<20×10⁶/mL was the WHO 1999 oligozoospermia threshold (modern WHO 2021 lower '
                      'reference limit is 16×10⁶/mL; absolute sterility requires azoospermia or complete '
                      'immotility).',
       'text': 'According to historical WHO 1999 / lecture cutoffs, a sperm count below what value defines '
               'marked oligozoospermia (severe subfertility)?'},
 615: {'explanation': 'Erection = parasympathetic/NANC (sacral S2–S4, pelvic splanchnic nerves); Emission = '
                      'sympathetic (T10–L2, upper lumbar); Ejaculation proper = somatic (pudendal nerve, '
                      'S2–S4; sacral/lower lumbar cord reflex).'},
 619: {'explanation': 'Ovulation occurs ~9–12 hours after the LH peak (and ~34–36 hours after the onset of '
                      'the LH surge).',
       'text': 'Ovulation occurs approximately how many hours after the LH peak?'},
 620: {'explanation': 'Subtract constant 14-day luteal phase: 32 − 14 = Day 18 from start of cycle (18 − 5 = '
                      'Day 13 after the end of menstruation).',
       'options': ['Day 14 from start (Day 14 from end)',
                   'Day 18 from start (Day 13 after the end of menstruation)',
                   'Day 10 from start (Day 5 after the end of menstruation)',
                   'Day 22 from start (Day 17 after the end of menstruation)']},
 629: {'explanation': 'Sperm can reach the ampulla as early as ~30 min after ejaculation, though '
                      'fertilization typically occurs several hours later following capacitation (12–24 h '
                      'oocyte viability window).'},
 630: {'explanation': 'Fertilin (ADAM1/ADAM2) binds oocyte plasma-membrane integrins to mediate sperm–egg '
                      'membrane fusion after the acrosome reaction (zona pellucida ZP3 binding involves '
                      'distinct ligands such as zonadhesin/β1,4-galactosyltransferase).',
       'text': 'Which protein on the sperm head binds integrins on the oocyte plasma membrane (oolemma) '
               'during sperm–egg membrane fusion?'},
 631: {'explanation': 'hCG appears in blood ~Day 6 / urine ~Day 14, peaks at weeks 8–10 (up to 10–12), then '
                      'declines toward weeks 16–20.'},
 652: {'modelAnswer': 'Significant bacteriuria: ≥10⁵ CFU/mL in midstream clean-catch urine (lower thresholds '
                      'apply to catheterized/suprapubic samples).\n'
                      'Treat asymptomatic bacteriuria in: (1) pregnancy, (2) endoscopic urologic procedures '
                      'with mucosal trauma, (3) neutropenia (note: IDSA 2019 considers evidence '
                      'insufficient/makes no formal recommendation for high-risk neutropenia).'},
 654: {'explanation': 'FTA-ABS/TPHA use the Nichols strain of T. pallidum (specific treponemal antibodies).'},
 655: {'modelAnswer': 'Jarisch–Herxheimer reaction: acute febrile reaction (fever, chills, myalgia, '
                      'hypotension) within ~2–24 h of initiating penicillin for any stage of syphilis (most '
                      'common in secondary syphilis); self-limiting within ~12–24 h.'},
 656: {'modelAnswer': 'Syphilis (T. pallidum): painless indurated chancre, rubbery painless nodes. Chancroid '
                      '(H. ducreyi): painful soft ulcer, tender suppurative buboes. LGV (C. trachomatis '
                      'L1–L3): transient painless papule → painful matted inguinal buboes (unilateral in '
                      '~2/3 of cases; groove sign).'},
 657: {'modelAnswer': 'Bivalent (16, 18), quadrivalent (6, 11, 16, 18), and 9-valent / Gardasil 9 (6, 11, '
                      '16, 18, 31, 33, 45, 52, 58) recombinant L1 capsid vaccines.'},
 662: {'modelAnswer': 'Universal rectovaginal swab screening for GBS at 36 0/7–37 6/7 weeks gestation (ACOG '
                      '797; previously 35–37 wks per CDC 2010), plus intrapartum IV penicillin G prophylaxis '
                      'if positive or risk factors present.'},
 663: {'modelAnswer': 'Listeriolysin O lyses the phagolysosome (escapes phagosome); ActA mediates '
                      'actin-polymerization rocket motility and cell-to-cell spread without exposing '
                      'Listeria to extracellular antibody.'},
 664: {'modelAnswer': 'Early congenital syphilis (<2 yrs): rhinitis (snuffles), maculopapular rash, '
                      'hepatosplenomegaly, osteochondritis. Late (>2 yrs): Hutchinson triad (notched '
                      'incisors, interstitial keratitis, CN VIII deafness), saber shins, and saddle nose '
                      '(sequela of early snuffles).'},
 665: {'modelAnswer': 'Critical window: first 16 weeks (especially 1st trimester; highest risk of severe '
                      'defects).\n'
                      'Classic triad: (1) Sensorineural deafness, (2) Cataracts, (3) Congenital heart '
                      'disease (classically PDA).\n'
                      'Prevention: MMR vaccine is live-attenuated and strictly contraindicated during '
                      'pregnancy (vaccinate non-pregnant susceptible women).'},
 666: {'modelAnswer': 'Primary maternal CMV: ~30–40% vertical transmission; ~10–15% symptomatic at birth '
                      '(petechiae, jaundice, microcephaly, hepatosplenomegaly, periventricular '
                      'calcifications); ~20% overall develop long-term sequelae (most commonly sensorineural '
                      'hearing loss).'},
 674: {'modelAnswer': 'Candida albicans: pH ≤4.5, thick white cottage-cheese discharge, budding '
                      'yeast/pseudohyphae on 10% KOH; tx: topical azole (e.g. clotrimazole) or oral '
                      'fluconazole 150 mg single dose.\n'
                      'Bacterial vaginosis (G. vaginalis): pH >4.5, thin gray fishy-odor discharge, clue '
                      'cells + positive 10% KOH whiff test; tx: oral/vaginal metronidazole (or '
                      'clindamycin).\n'
                      'Trichomonas vaginalis: pH >4.5, frothy yellow-green discharge + strawberry cervix, '
                      'motile flagellated trophozoites; tx: oral metronidazole 500 mg BID × 7 d (women) / 2 '
                      'g single dose (men) + treat partner.',
       'text': 'Contrast Candidiasis, Bacterial Vaginosis, and Trichomoniasis (pH, discharge, microscopy, '
               'and treatment).'},
 681: {'explanation': 'Late/unknown-duration latent syphilis (>1 yr) with penicillin allergy requires '
                      'doxycycline 100 mg BID × 28 days (primary, secondary, or early latent <1 yr = 14 '
                      'days).',
       'text': 'What is the regimen for late/unknown-duration latent syphilis in a patient allergic to '
               'penicillin?'},
 682: {'explanation': 'Benzathine penicillin G is the only proven safe and effective therapy for syphilis in '
                      'pregnancy (late latent/unknown duration: 2.4 MU IM weekly × 3 weeks; early syphilis: '
                      '1 dose, optional 2nd dose 1 wk later).'},
 685: {'explanation': 'Routine Giemsa Tzanck smears show multinucleated giant cells, nuclear molding, and '
                      'ballooning degeneration. Cowdry A intranuclear inclusions are classically seen on H&E '
                      'biopsy histology or Pap stain (PCR is the modern gold standard).'},
 699: {'explanation': 'Treat asymptomatic bacteriuria in pregnancy and before endoscopic urologic procedures '
                      'with mucosal trauma. (Neutropenia is often listed in classic texts; IDSA 2019 notes '
                      'insufficient evidence for a formal recommendation.)'},
 706: {'explanation': 'Jarisch–Herxheimer reaction occurs after treating any stage of syphilis (most common '
                      'in 2°) and typically resolves within ~12–24 h.'},
 711: {'explanation': 'HVS is unsuitable for culture/microscopy in adult females because adult squamous '
                      'vaginal epithelium is not infected by N. gonorrhoeae (use endocervical swab for '
                      'culture; vulvovaginal swab IS preferred for NAAT).',
       'text': 'Which specimen is NOT suitable for diagnosing female gonorrhea by culture/microscopy?'},
 714: {'explanation': 'GBS is the leading cause of early-onset neonatal sepsis (~30–40% of cases); note ~81% '
                      'of term EO-GBS cases occur in infants born to screen-negative mothers. Screen ALL '
                      'pregnant women at 36 0/7–37 6/7 wks (previously 35–37 wks per CDC 2010) + intrapartum '
                      'IV penicillin G.'},
 716: {'explanation': 'Per Kimberlin et al. (2001), 39% of disseminated neonatal HSV cases lack skin lesions '
                      '(vs. 32% CNS disease and 17% SEM disease). Start IV acyclovir empirically without '
                      'waiting for PCR.',
       'text': 'What percentage of babies with disseminated neonatal HSV infection may present WITHOUT skin '
               'lesions?'},
 736: {'modelAnswer': 'Early pregnancy barrier: (1) Syncytiotrophoblast, (2) Cytotrophoblast (& basal '
                      'lamina), (3) Villous connective tissue (extraembryonic mesoderm) core, (4) Fetal '
                      'capillary endothelium (& basal lamina).\n'
                      'Late pregnancy: cytotrophoblast becomes sparse/discontinuous, villous CT thins '
                      'markedly, and basal laminae fuse to maximize maternal–fetal exchange.'},
 739: {'modelAnswer': 'Primary spermatocytes — the largest & commonest spermatogenic cells seen in '
                      'sections.\n'
                      '- 46-d chromosomes, 4n DNA; remains ~22 days in prophase I.',
       'text': 'Spotter 1 — Largest Tubule Cell: Biopsy of normal testis shows large cells with swirling '
               'chromatin inside the adluminal compartment. Identify the cell and state its chromosomal/DNA '
               'content.'},
 740: {'modelAnswer': 'Sertoli-cell-only appearance from irreversible thermal damage in cryptorchidism.\n'
                      '- No germ cells seen anywhere.',
       'text': 'Spotter 2 — Tubular Fibrosis After Cryptorchidism: An adult with an undescended testis '
               'undergoes biopsy showing tubules lined exclusively by elongated columnar cells with indented '
               'basal nuclei. Identify this finding.'},
 741: {'modelAnswer': 'Interstitial cells of Leydig containing Reinke crystals (testosterone-producing).\n'
                      '- ICSH/LH target.',
       'text': 'Spotter 3 — Steroid Cell Crystals: EM of polygonal interstitial cells shows extensive SER, '
               'tubular mitochondrial cristae, lipid droplets, NO secretory vesicles, and rod-shaped '
               'crystals. Identify the cell, crystals, and tropic hormone.'},
 742: {'modelAnswer': 'Vas deferens (ductus deferens) — site of vasectomy.\n'
                      '- Smooth muscle layers: inner longitudinal, middle circular, outer longitudinal.',
       'text': 'Spotter 4 — Narrow Star-Shaped Lumen: Cross-section of a male genital duct shows a tiny '
               'folded lumen, pseudostratified columnar epithelium with stereocilia, and 3 massive smooth '
               'muscle layers. Identify the duct and list its muscle layers.'},
 743: {'modelAnswer': 'Corpora amylacea (incidental aging concretions) + transition-zone/periurethral '
                      'glandular hyperplasia (BPH) causing urinary obstruction.\n'
                      '- Note: prostatic urethra appears crescentic/V-shaped in cross-section due to the '
                      'urethral crest.',
       'text': 'Spotter 5 — Elderly Man Obstruction: Histology of prostate from a 72-year-old man shows pink '
               'concentric calcified bodies inside glandular lumina and enlarged inner periurethral glands. '
               'Identify both findings.'},
 744: {'modelAnswer': 'Atretic follicle (only 0.1–0.2% of follicles mature and ovulate).\n'
                      '- ~99.8% of follicles undergo atresia.',
       'text': 'Spotter 6 — Degenerating Ovarian Follicle: Ovarian cortex shows a degenerating follicle '
               'invaded by fibroblasts and macrophages with apoptotic granulosa cells. Identify this '
               'structure and its frequency.'},
 745: {'modelAnswer': 'Post-ovulatory (secretory) fallopian tube mucosa — festooned appearance.\n'
                      '- Progesterone-dominated phase.',
       'text': 'Spotter 7 — Festooned Tube Lining: Biopsy of fallopian tube ampulla shows secretory peg '
               'cells projecting taller than ciliated cells. Identify the phase and dominant hormone.'},
 746: {'modelAnswer': 'Stratum vasculare (middle thickest layer of myometrium).\n'
                      '- Compresses blood vessels after delivery to prevent postpartum hemorrhage.',
       'text': "Spotter 8 — Figure-'8' Hemostasis: A thick smooth muscle layer of the uterus contains "
               'interlacing circular & oblique bundles surrounding large blood vessels. Identify this layer '
               'and its clinical role.'},
 747: {'modelAnswer': 'Vagina — glycogen-rich vacuolated epithelium lacking true glands (note: fallopian '
                      'tube also lacks multicellular glands).\n'
                      '- Lactobacilli ferment glycogen to lactic acid (low pH).',
       'text': 'Spotter 9 — Vacuolated Gland-Free Mucosa: Slide shows stratified squamous non-keratinized '
               'epithelium appearing pale/vacuolated, with Langerhans cells and NO glands in the lamina '
               'propria. Identify this organ and its protective mechanism.'},
 748: {'modelAnswer': 'Colostrum — provides passive gut immunity (secretory IgA) to the newborn.\n'
                      '- Continues ~3 days postpartum.',
       'text': 'Spotter 10 — First Milk After Labor: Microscopy of mammary alveoli 2 days postpartum shows a '
               'thick, yellowish secretion high in protein & secretory IgA, and LOW in fat and lactose. '
               'Identify this secretion and state its duration and main function.'},
 762: {'explanation': 'Granulosa lutein cells (~80% of corpus luteum) are the primary progesterone '
                      'secretors, assisted by smaller theca lutein cells.',
       'options': ['Granulosa lutein cells (with theca lutein)',
                   'Sertoli cells',
                   'Primary oocyte',
                   'Ovarian surface epithelium']},
 766: {'explanation': 'Histology texts typically cite ~64 days (physiology texts such as Guyton cite ~74 '
                      'days).',
       'text': 'In classic histology texts, the duration of spermatogenesis is commonly cited as:'},
 780: {'text': 'Which accessory gland has highly folded mucosa and contributes the majority (~60–70%) of '
               'ejaculate volume?'},
 784: {'explanation': "Ovarian surface ('germinal') epithelium is a simple cuboidal/flattened modified "
                      'mesothelium (continuous with peritoneal mesothelium) → gives rise to ~70% of ovarian '
                      'tumors.'},
 790: {'explanation': 'Corpora albicantia are fibrous hyaline scars that slowly involute/resorb over months '
                      'to years.'},
 796: {'explanation': 'Vagina (8–9 cm) has no glands; lubricated by cervical mucus & capillary plexus '
                      'transudate. (Note: the fallopian tube also lacks true multicellular glands, relying '
                      'on unicellular peg cells.)',
       'text': 'Which organ of the female reproductive tract is lined by stratified squamous epithelium and '
               'contains NO glands?'},
 797: {'explanation': 'Glycogen is metabolized by Lactobacilli (Döderlein bacilli) into lactic acid (low pH '
                      '~3.8–4.5), protecting against bacterial invasion. (Sperm use seminal fructose, not '
                      'vaginal glycogen.)'},
 816: {'modelAnswer': 'Primarily sexual intercourse (non-sexual fomite transmission via wet towels/seats is '
                      'exceedingly rare/theoretical); also rarely perinatal during delivery.'},
 817: {'modelAnswer': 'Elevated vaginal pH (>4.5), loss of normal Lactobacilli (Döderlein bacilli; e.g., '
                      'broad-spectrum antibiotics, hypoestrogenism), menstruation, and unprotected sexual '
                      'intercourse.'},
 818: {'modelAnswer': 'Majority (~50–77%; older lecture texts quote up to 95%) of infected men are '
                      'asymptomatic carriers; women commonly present with frothy yellow-green malodorous '
                      'discharge, pruritus, dysuria, and strawberry cervix.'},
 819: {'modelAnswer': '1. Saline wet mount (40–60% sensitive; motile pear-shaped trophozoites with jerky '
                      'motility).\n'
                      "2. Culture on modified Diamond's (or Trussell & Johnson) medium — most sensitive "
                      'culture method (historical gold standard, superseded by NAAT where available).\n'
                      '3. NAAT (>95% sensitivity/specificity — modern gold standard).'},
 820: {'modelAnswer': 'Treat BOTH sexual partners. CDC 2021 regimen: oral metronidazole 500 mg BID × 7 days '
                      '(women, preferred) or 2 g PO single dose (men; alternative for women). Do NOT rely on '
                      'vaginal suppositories/gels (fail to eradicate urethral/glandular reservoirs). '
                      'Pregnancy: oral metronidazole is safe in ALL trimesters and recommended for '
                      'symptomatic women (avoid tinidazole in pregnancy). Prevent by safe sex/condoms & '
                      'simultaneous partner therapy.'},
 826: {'explanation': 'Majority (~50–77%; some older lecture texts quote up to 95%) of infected males are '
                      'asymptomatic carriers, making simultaneous partner treatment essential.'},
 828: {'explanation': "Modified Diamond's (or Trussell & Johnson) medium is the most sensitive culture "
                      'method (~75–85% sensitivity; historical gold standard, superseded by NAAT >95%).'},
 829: {'modelAnswer': 'Metronidazole 500 mg PO BID × 7 days (preferred in women; CDC 2021) or 2 g PO single '
                      'dose (preferred in men; alternative in women). MUST treat BOTH sexual partners '
                      'simultaneously! (Vaginal suppositories alone do not eradicate urethral/glandular '
                      'reservoirs.)'},
 830: {'correctIndex': 0,
       'explanation': 'Under CDC 2021 STI Guidelines, oral metronidazole is NOT contraindicated in the 1st '
                      'trimester or any trimester and is recommended for symptomatic pregnant women to '
                      'reduce preterm birth/PROM risk (avoid tinidazole in pregnancy). Clotrimazole is an '
                      'antifungal with negligible cure rates for T. vaginalis (historical palliative exam '
                      'note only).',
       'options': ['Oral metronidazole (safe in all trimesters)',
                   'Oral tinidazole single dose',
                   'Topical clotrimazole alone (curative)',
                   'No treatment until 6 months postpartum'],
       'text': 'How should symptomatic Trichomonas vaginalis infection be treated during pregnancy '
               '(including the 1st trimester)?'},
 833: {'explanation': 'Metronidazole is classically associated with a disulfiram-like reaction with alcohol '
                      '(note CDC 2021 removed strict abstinence for metronidazole due to limited evidence; '
                      'still strictly required for tinidazole).'},
 836: {'text': 'Which organism is the MOST common bacterial cause of sexually transmitted infections '
               '(highest prevalence ages 15–24)?'},
 840: {'explanation': 'Fluoroquinolones (ofloxacin) and tetracyclines (doxycycline) are avoided during '
                      'pregnancy. Short-course doxycycline (≤21 d) is compatible with breastfeeding '
                      '(AAP/CDC/LactMed). CDC alternative in pregnancy: erythromycin 500 mg QID × 7 d (or '
                      'amoxicillin 500 mg TID × 7 d).',
       'options': ['Azithromycin 1 g PO single dose',
                   'Erythromycin 500 mg QID × 7 d',
                   'Doxycycline 100 mg/12h × 7 d & Ofloxacin',
                   'Amoxicillin 500 mg TID × 7 d'],
       'text': 'Which antibiotics are avoided in pregnancy for Chlamydia treatment (note: short-course '
               'doxycycline is compatible with breastfeeding)?'},
 841: {'explanation': 'CDC 2021 recommends Chlamydia TOC at ~4 weeks post-treatment during pregnancy only. '
                      'Routine 3-month retesting (3–6 months <25 yrs in UK BASHH) screens for reinfection.'},
 845: {'explanation': 'BASHH/WHO recommends ceftriaxone 1 g IM single dose (CDC 2021: 500 mg IM, or 1 g if '
                      '≥150 kg). Acyclovir is for HSV, not gonorrhea.'},
 847: {'explanation': 'UK BASHH guidelines recommend TOC for all gonorrhea (2 wks by NAAT; 72 h culture if '
                      'symptomatic). Note US CDC 2021 restricts TOC to pharyngeal gonorrhea (7–14 d) and '
                      'pregnancy. Always include partner notification & 7-day abstention.'},
 849: {'explanation': 'Strawberry cervix (colpitis macularis — punctate cervical hemorrhages) is seen in '
                      'only ~1–2% on naked-eye speculum exam, rising to ~45% under colposcopy.'},
 850: {'explanation': 'NAAT is the modern gold standard for T. vaginalis (>95% sensitivity and specificity), '
                      'detecting low-burden or non-viable organisms without requiring immediate wet-mount '
                      'microscopy.'},
 853: {'explanation': 'HSV persists as circular episomes inside neuronal cell bodies of trigeminal, '
                      'cervical, lumbosacral, or autonomic ganglia.',
       'options': ['Lymph nodes',
                   'Neuronal cell bodies of sensory/autonomic ganglia',
                   'Hepatocytes',
                   'Bone marrow']},
 855: {'explanation': 'Antivirals must start promptly for 1st episode: Acyclovir 400 mg TID or Valacyclovir '
                      '1 g BID × 7–10 days (note: valacyclovir 500 mg BID × 3 days is for recurrent '
                      'episodes).'},
 862: {'explanation': 'Classic texts cite a disulfiram-like reaction with metronidazole + alcohol; note CDC '
                      '2021 dropped strict alcohol abstinence for metronidazole (insufficient evidence), '
                      'though it still applies to tinidazole and BNF advises caution.'},
 866: {'explanation': 'Test-of-cure (when indicated, e.g., pregnant Chlamydia at 4 wks, pharyngeal GC at '
                      '7–14 d, or BASHH all-GC at 2 wks) must wait for dead organism DNA to clear (2–4 wks '
                      'on NAAT). Routine 3-month testing is for reinfection screening.',
       'text': 'Best timing to re-screen for reinfection after Chlamydia/Gonorrhea treatment (noting '
               'test-of-cure is earlier when indicated):'},
 868: {'modelAnswer': 'Mammary gland: Resting (many ducts, minimal alveoli, abundant fibrous/adipose stroma) '
                      'vs Lactating (markedly expanded secretory alveoli, minimal stroma, lipid-rich '
                      'eosinophilic secretion).\n'
                      'Placental barrier: Early (syncytiotrophoblast, cytotrophoblast, villous CT core, '
                      'fetal endothelium) vs Late (cytotrophoblast sparse/discontinuous, CT thins, fused '
                      'basal laminae).'},
 877: {'note': 'Harmonized WHO spermatocytic tumor terminology.',
       'options': ['Spermatocytic tumor (formerly spermatocytic seminoma)',
                   'Classic seminoma',
                   'Choriocarcinoma (or subset of seminoma)',
                   'Mature teratoma']},
 886: {'explanation': 'The cytotrophoblast attenuates/becomes discontinuous and villous CT thins markedly in '
                      'late pregnancy, reducing diffusion distance.',
       'text': 'Which layer becomes sparse/discontinuous in the placental barrier during late pregnancy to '
               'increase maternal–fetal exchange?'},
 889: {'explanation': 'Loss of E-cadherin (CDH1) causes discohesive single-file/targetoid infiltration; ILC '
                      'is also typically ER+/PR+ and HER2− (separate biological feature).',
       'note': 'Decoupled E-cadherin loss from ER+/PR+ causality.'},
 891: {'explanation': 'Persistent Müllerian duct syndrome (PMDS) from absent MIH/AMH results in retained '
                      'uterus and fallopian tubes in an otherwise normal 46,XY male (often with '
                      'cryptorchidism).'},
 893: {'modelAnswer': '21α-hydroxylase deficiency classic triad: (1) Virilization/ambiguous genitalia in '
                      '46,XX infants (excess adrenal androgens), (2) Hyponatremia / hypotension (aldosterone '
                      'loss), (3) Hyperkalemia.'},
 914: {'explanation': 'WHO MEC Category 4: age ≥35 years AND ≥15 cigarettes/day (<15/day = Category 3) due '
                      'to elevated cardiovascular/VTE risk.'},
 925: {'subQuestions': {2: {'modelAnswer': 'Cortex: primordial, primary, secondary, and mature (Graafian) '
                                           'follicles plus corpora lutea/albicantia in spindle-cell stroma.\n'
                                           'Medulla: loose fibroelastic connective tissue with blood '
                                           'vessels, lymphatics, and nerves.'}}},
 927: {'subQuestions': {1: {'modelAnswer': '(1) Type I endometrioid carcinoma (expected classic association '
                                           'with obesity, diabetes, and unopposed estrogen): resembles '
                                           'normal endometrial glands (PTEN mutations).\n'
                                           '(2) Type II serous carcinoma (typically older thin women, '
                                           'estrogen-independent): papillary growth with high-grade nuclei '
                                           '(TP53 mutations).'}}},
 929: {'subQuestions': {1: {'modelAnswer': 'Light microscopy: eosinophilic cytoplasm and rod-shaped Reinke '
                                           'crystals.\n'
                                           'Electron microscopy: abundant smooth ER, lipid droplets, and '
                                           'tubular mitochondrial cristae.\n'
                                           'Function: secretes testosterone → induces male secondary sexual '
                                           'characteristics.'}}},
 930: {'note': 'Fixed Case 6 Part C Method of Spread and removed stem meta-leak.',
       'subQuestions': {2: {'modelAnswer': 'Lymphatic spread to axillary lymph nodes and hematogenous spread '
                                           'with characteristic predilection for serosal surfaces '
                                           '(peritoneum/retroperitoneum), GI tract, ovaries/uterus, bone '
                                           'marrow, and leptomeninges. (Also note: high frequency of '
                                           'multicentricity within the same breast and bilaterality in the '
                                           'contralateral breast.)'}},
       'text': 'The Targetoid Pattern Case\n'
               '\n'
               'A breast pathology biopsy shows invasive tumor cells arranged around benign ducts producing '
               "a classic 'targetoid' pattern."},
 931: {'explanation': 'Integrated case (Menstrual Bleeding / Progesterone) with 1 structured sub-question.',
       'subQuestions': {0: {'text': 'Part A. Describe the expected microscopic changes of the endometrium '
                                    'after 3 weeks of progesterone therapy.'}}},
 932: {'note': "Removed '(Stem completed from original fragment.)' meta-leak.",
       'text': 'The Leiomyoma Case\n'
               '\n'
               'A pregnant woman with a known uterine leiomyoma presents with vomiting, fever, and acute '
               'abdominal pain.'},
 933: {'explanation': 'Integrated case (Penile Urethral Trauma & Extravasation) with 4 structured '
                      'sub-questions.',
       'subQuestions': {0: {'text': 'Part A. Which fascial compartment receives the extravasated urine?'},
                        1: {'modelAnswer': "Colles' fascia is continuous superiorly with Scarpa's fascia of "
                                           'the anterior abdominal wall, allowing urine to track upward. It '
                                           'fuses posteriorly with the perineal membrane and laterally with '
                                           "the ischiopubic rami (while Scarpa's fascia fuses with the "
                                           'fascia lata of the thigh just below the inguinal ligament), '
                                           'preventing spread into the thighs or anal triangle.',
                            'text': 'Part B. Explain anatomically why urine tracks onto the anterior '
                                    'abdominal wall but not into the thighs or anal triangle.'},
                        2: {'text': 'Part C. Contrast where urine would extravasate if the membranous '
                                    'urethra ruptured above the perineal membrane.'},
                        3: {'text': 'Part D. Which paired accessory gland sits inside the deep perineal '
                                    'pouch?'}}},
 934: {'subQuestions': {2: {'modelAnswer': 'Copper IUD (non-hormonal), LNG-IUS, or DMPA injection '
                                           '(rifampicin is a potent CYP3A4 inducer that also reduces POP and '
                                           'subdermal implant efficacy — avoid POP during rifampicin and for '
                                           '28 days after).'}}},
 937: {'subQuestions': {2: {'modelAnswer': 'Cryptorchidism primarily predisposes to adult-type GCNIS-derived '
                                           'germ cell tumors (especially seminoma) with elevated bilateral '
                                           'malignancy risk — distinct from infant yolk sac tumor, which is '
                                           'non-GCNIS pediatric disease.'}}},
 938: {'subQuestions': {2: {'modelAnswer': 'Early placental barrier: syncytiotrophoblast, cytotrophoblast '
                                           '(and its basal lamina), villous connective tissue (mesoderm) '
                                           'core, and fetal capillary endothelium (and basal lamina).\n'
                                           'Late pregnancy: cytotrophoblast becomes sparse/discontinuous, '
                                           'villous CT thins markedly, and basal laminae fuse for faster '
                                           'exchange.'}}},
 940: {'explanation': 'Integrated case (Ambiguous Newborn & Electrolyte Crisis — CAH) with 4 structured '
                      'sub-questions.',
       'subQuestions': {0: {'text': 'Part A. State the deficient enzyme and classic clinical/electrolyte '
                                    'triad.'},
                        1: {'text': 'Part B. Contrast this with normal 46,XY male fetal sexual '
                                    'differentiation.'},
                        2: {'text': 'Part C. Name the adult male structures derived from the mesonephric '
                                    '(Wolffian) duct.'},
                        3: {'text': 'Part D. Name the adult female structure derived from the urethral '
                                    '(urogenital) folds.'}}},
 941: {'subQuestions': {1: {'modelAnswer': 'A: Dark-field microscopy (motile spirochetes) + serology. B: PCR '
                                           '(gold standard); Tzanck/Giemsa shows multinucleated giant cells '
                                           '(Cowdry A inclusions classically on H&E/Pap, rarely Giemsa). C: '
                                           'Gram stain / culture.'},
                        2: {'modelAnswer': 'A: Benzathine penicillin G (if penicillin-allergic in '
                                           'primary/early syphilis → doxycycline 14 d; late/unknown latent → '
                                           '28 d). B: Oral acyclovir/valacyclovir. C: Azithromycin or '
                                           'ceftriaxone.'}}},
 942: {'explanation': 'Integrated case (BPH & ED) with 4 structured sub-questions.',
       'subQuestions': {0: {'modelAnswer': 'BPH — DHT accumulation stimulates stromal & epithelial '
                                           'hyperplasia in the transition zone (periurethral region).'},
                        1: {'modelAnswer': "Posterior surface faces the rectum (via Denonvilliers' fascia); "
                                           'prostate cancer most commonly arises in the peripheral zone.'}}},
 944: {'modelAnswer': "Termed 'inflammatory' because tumor emboli invade and obstruct dermal lymphatics → "
                      "erythema, warmth, edema, and peau d'orange mimicking acute mastitis/inflammation "
                      '(without true infection). HER2/NEU amplification indicates aggressive baseline '
                      'prognosis and predicts response to anti-HER2 therapy (trastuzumab).'},
 954: {'modelAnswer': 'N. gonorrhoeae ophthalmia neonatorum: presents 2–5 days after birth; hyperacute '
                      'profuse purulent exudate; lab: intracellular Gram-negative diplococci on smear, '
                      'Thayer–Martin culture, or NAAT.\n'
                      'C. trachomatis ophthalmia neonatorum: presents 5–14 days after birth; milder '
                      'mucopurulent exudate; lab: Giemsa intracytoplasmic inclusions or NAAT (gold '
                      'standard).'},
 973: {'modelAnswer': 'Complete mole: empty ovum; 46,XX (or 46,XY); diffuse villous edema & trophoblastic '
                      'hyperplasia; NO fetal tissue; higher risk of choriocarcinoma (~2–3%).\n'
                      'Partial mole: normal ovum + 2 sperm; triploid (69,XXX / 69,XXY / 69,XYY); focal edema '
                      '& mild trophoblastic hyperplasia; fetal tissue present; rare choriocarcinoma.',
       'note': 'Added 46,XY and 69,XXX/XYY karyotypes.'},
 975: {'modelAnswer': 'Invasive ductal carcinoma (IDC): cohesive tubules/glands, E-cadherin+, usually '
                      'unilateral.\n'
                      "Invasive lobular carcinoma (ILC): discohesive single-file ('Indian file')/targetoid "
                      'pattern, E-cadherin−, higher frequency of bilaterality & multicentricity (~20%).',
       'note': 'Qualified bilaterality as higher frequency, not absolute.'},
 976: {'modelAnswer': "Three true uterine ligaments: (1) Transverse cervical (Mackenrodt's/cardinal) — main "
                      'support, (2) Uterosacral, (3) Pubocervical.\n'
                      'Perineal body role: central fibromuscular node anchoring levator ani and perineal '
                      'muscles to prevent pelvic organ prolapse.'},
 982: {'modelAnswer': 'Positive feedback threshold: sustained estradiol >200 pg/mL for ~48 hours switches '
                      'hypothalamic–pituitary feedback from negative to positive → triggers the mid-cycle LH '
                      'surge.'},
 1002: {'modelAnswer': 'Seminoma: peak 30–40 yrs; gross homogeneous pale fleshy lobulated mass without '
                       'hemorrhage/necrosis; micro uniform fried-egg clear cells with lymphocytic septa; '
                       'markers never ↑ AFP (~10–15% mildly ↑ β-hCG, ↑ LDH); exquisitely radiosensitive.\n'
                       'Yolk sac (endodermal sinus) tumor: peak <3 yrs (infants/children); gross yellow-gray '
                       'mucinous/cystic mass with hemorrhage/necrosis; micro Schiller–Duval bodies; marker '
                       'markedly ↑ AFP; radioresistant (treated with platinum-based chemotherapy).',
        'note': 'Added gross features, yolk sac radioresistance, and seminoma β-hCG/LDH.'},
 1003: {'modelAnswer': 'Choriocarcinoma: highly malignant trophoblastic neoplasm composed of both '
                       'cytotrophoblasts and syncytiotrophoblasts with NO chorionic villi, extensive '
                       'hemorrhage/necrosis, and early hematogenous spread (lungs, brain, liver). Rising or '
                       'plateauing serum β-hCG post-evacuation flags persistent GTD/choriocarcinoma.'},
 1005: {'modelAnswer': 'Lateral pelvic wall structures crossed by vas deferens: external iliac vessels, '
                       'obliterated umbilical artery, obturator nerve/vessels, superior vesical vessels, and '
                       'ureter (near bladder base). Joins duct of seminal vesicle to form the ejaculatory '
                       'duct, which traverses the prostate to open into the prostatic urethra.'},
 1007: {'modelAnswer': 'Clomiphene citrate: SERM blocking hypothalamic ER → prevents negative feedback → ↑ '
                       'GnRH, FSH, LH → ovulation induction (PCOS); SEs: hot flushes, multiple gestation, '
                       'OHSS.\n'
                       'Danazol: synthetic attenuated androgen suppressing midcycle GnRH/LH/FSH surge (binds '
                       'androgen/progestin/glucocorticoid receptors); uses: endometriosis, fibrocystic '
                       'breast disease; SEs: virilization, acne, hirsutism, voice deepening, weight gain, '
                       'hepatotoxicity, dyslipidemia.'},
 1009: {'modelAnswer': 'Mifepristone (RU-486): competitive progesterone/glucocorticoid receptor antagonist; '
                       'uses: medical termination of pregnancy (with misoprostol), Cushing syndrome.\n'
                       'Misoprostol (PGE₁ analog): uterine contraction & cervical ripening (labor induction, '
                       'PPH, medical abortion).\n'
                       'Dinoprostone (PGE₂ analog): cervical ripening and labor induction.'},
 1011: {'modelAnswer': "Postmenopausal estrogen loss: (1) Bone — loss of estrogen's inhibition of "
                       'osteoclasts increases bone resorption → osteoporosis. (2) Lipids — reduced hepatic '
                       'LDL-receptor clearance elevates total cholesterol and LDL while lowering HDL, '
                       'increasing cardiovascular risk. (3) Vasomotor — hot flashes.'},
 1015: {'modelAnswer': 'Clinical triad/features: profuse frothy yellow-green malodorous discharge, '
                       'vulvovaginal pruritus/dysuria, and strawberry cervix (colpitis macularis; pH >4.5).\n'
                       'Trophozoite morphology: pear-shaped with 4 anterior + 1 recurrent flagellum, '
                       'undulating membrane, axostyle, and single oval nucleus (no cyst stage).'},
 1029: {'modelAnswer': 'First-line empiric dual coverage: Ceftriaxone IM single dose (1 g BASHH/WHO; 500 mg '
                       'CDC 2021, 1 g if ≥150 kg) + doxycycline 100 mg PO BID × 7 d (or azithromycin 1 g PO '
                       'single dose if Chlamydia unexcluded / pregnant).'}}

TEXT_CLEANUPS: list[tuple[str, str]] = [
    ("pruritis", "pruritus"),
    ("Nichol's strain", "Nichols strain"),
    ("Trussel's & Johnson's", "Trussell & Johnson"),
    ("Aciclovir", "Acyclovir"),
    ("Norgestrel contraceptive", "Levonorgestrel contraceptive"),
    ("breast/ uterus", "breast/uterus"),
    ("GnRH/ FSH", "GnRH/FSH"),
    ("50,000 U/ kg", "50,000 U/kg"),
    ("amenorrhea/ weight", "amenorrhea/weight"),
    ("LH/ T", "LH/T"),
    ("destructive/ immunomodulatory", "destructive/immunomodulatory"),
    ("rash/ condyloma", "rash/condyloma"),
    ("L1– L3", "L1–L3"),
    ("13– 40", "13–40"),
    ("mg/ day", "mg/day"),
    ("cervix/ fornix", "cervix/fornix"),
    ("cuboidal/ columnar", "cuboidal/columnar"),
    ("ampulla– isthmus", "ampulla–isthmus"),
    ("stroma/ adipose", "stroma/adipose"),
    ("pg/ mL", "pg/mL"),
    (" (#)", " (contraindicated)"),
    ("CI (#)", "CI"),
]

def polish_text(value: str) -> str:
    out = value
    for bad, good in TEXT_CLEANUPS:
        if bad in out:
            out = out.replace(bad, good)
    return out.strip()
