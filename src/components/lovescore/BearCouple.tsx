import { motion, useReducedMotion } from "framer-motion";

export function BearCouple({ upset, delighted, angry = false }: { upset: boolean; delighted: boolean; angry?: boolean }) {
  const reducedMotion = useReducedMotion();
  return (
    <svg viewBox="0 0 320 240" role="img" aria-label={upset ? "Dudu comforting a pouting Bubu" : "Bubu and Dudu holding hands"} className="mx-auto w-full max-w-[320px] overflow-visible">
      <ellipse cx="160" cy="220" rx="115" ry="12" fill="#EAC2C9" opacity="0.4" />
      <motion.g key={`brown-${delighted}`} style={{ transformOrigin: "82px 212px" }} animate={reducedMotion ? undefined : delighted ? { y: [0, -9, 0, -5, 0], rotate: [-5, 5, -5, 5, -5], x: [0, 3, 0, -3, 0] } : { y: [0, -4, 0] }} transition={{ duration: delighted ? 1.8 : 3.4, repeat: Infinity, ease: "easeInOut" }}>
        <Bear panda={false} upset={false} delighted={delighted} dancing={delighted} />
      </motion.g>
      {upset ? <g transform="translate(111 34) scale(0.78)"><PoutingPanda angry={angry} /></g> : <motion.g key={`white-${delighted}`} animate={reducedMotion ? { x: -5, rotate: -4 } : delighted ? { x: [-5, -8, -5, -2, -5], rotate: [5, -5, 5, -5, 5], y: [0, -5, 0, -9, 0] } : { x: -5, rotate: -4, y: [0, -3, 0] }} style={{ transformOrigin: "225px 210px" }} transition={{ duration: delighted ? 1.8 : 3.4, repeat: reducedMotion ? 0 : Infinity, ease: "easeInOut" }}>
        <g transform="translate(146 0)"><Bear panda upset={false} delighted={delighted} dancing={delighted} /></g>
      </motion.g>}
      <motion.g animate={reducedMotion ? undefined : { scale: [1, 1.12, 1], y: [0, -5, 0] }} transition={{ duration: 1.7, repeat: Infinity }} style={{ transformOrigin: "161px 150px" }}>
        <path d="M160 175 C146 166 151 158 160 164 C169 158 174 166 160 175Z" fill="#E68096" stroke="#783F38" strokeWidth="1.5" />
      </motion.g>
      {[0, 1, 2].map((index) => <motion.text key={index} x={92 + index * 66} y={40 - (index % 2) * 14} fontSize={index === 1 ? 23 : 15} fill="#D87794" animate={reducedMotion ? undefined : { y: [0, -12, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 2.6, delay: index * 0.6, repeat: Infinity }}>♡</motion.text>)}
      {delighted && [0, 1].map((index) => <motion.text aria-hidden="true" key={`note-${index}`} x={index === 0 ? 10 : 294} y={105 + index * 20} fontSize="22" fill="#C67D96" animate={reducedMotion ? undefined : { y: [0, -15, 0], rotate: [-12, 12, -12], opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.8, delay: index * 0.4, repeat: Infinity }}>♪</motion.text>)}
    </svg>
  );
}

function Bear({ panda, upset, delighted, dancing }: { panda: boolean; upset: boolean; delighted: boolean; dancing: boolean }) {
  const reducedMotion = useReducedMotion();
  const color = panda ? "#FFFEFC" : "#DCA68A";
  const ink = "#60382F";
  return (
    <g stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path
        d={dancing
          ? "M47 144 Q39 159 40 175 L38 191 Q24 218 44 215 L66 210 Q83 219 105 212 Q117 231 129 218 Q135 211 127 196 L130 173 Q132 156 127 146Z"
          : "M47 144 Q29 149 25 164 Q24 175 40 171 L38 191 Q24 218 44 215 L66 210 Q83 219 105 212 Q117 231 129 218 Q135 211 127 196 L130 173 Q147 181 149 169 Q150 154 127 146Z"}
        fill={color}
      />
      {dancing && <>
        <motion.path d="M45 155 Q20 137 16 147 Q10 158 38 170" fill={color} style={{ transformOrigin: "43px 158px" }} animate={reducedMotion ? undefined : { rotate: [-18, 15, -18] }} transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }} />
        <motion.path d="M127 155 Q150 137 155 148 Q161 160 135 171" fill={color} style={{ transformOrigin: "128px 158px" }} animate={reducedMotion ? undefined : { rotate: [18, -15, 18] }} transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }} />
      </>}
      {panda && <>
        <path d="M69 147 Q67 163 77 164 Q84 165 86 156 Q90 167 98 163 Q104 160 101 148" fill={ink} />
        <path d="M45 211 Q37 221 46 222 Q55 224 59 213 M105 211 Q114 223 122 220 Q129 216 120 208" fill={ink} />
      </>}
      <circle cx="31" cy="58" r="17" fill={panda ? ink : color} />
      <circle cx="131" cy="57" r="17" fill={panda ? ink : color} />
      {!panda && <><circle cx="31" cy="58" r="9" fill={ink} stroke="none" /><circle cx="131" cy="57" r="9" fill={ink} stroke="none" /></>}
      <path d="M12 112 C8 76 31 39 78 38 C125 34 151 67 153 108 C160 144 135 157 84 158 C34 159 9 149 12 112Z" fill={color} />
      {panda && <><ellipse cx="29" cy="52" rx="13" ry="16" transform="rotate(30 29 52)" fill={ink} stroke="none" /><ellipse cx="134" cy="57" rx="15" ry="17" transform="rotate(-25 134 57)" fill={ink} stroke="none" /></>}
      <circle cx="40" cy="131" r="13" fill={panda ? "#F7B2B3" : "#F3C477"} stroke="none" />
      <circle cx="128" cy="131" r="13" fill={panda ? "#F7B2B3" : "#F3C477"} stroke="none" />
      {upset ? <>
        <path d="M53 108 l12 5 M104 113 l12 -5" />
        <path d="M78 136 Q84 129 91 136" />
      </> : <>
        {delighted ? <path d="M54 117 Q60 106 66 117 M105 117 Q111 106 117 117" /> : <><ellipse cx="60" cy="114" rx="6" ry="7" fill={ink} stroke="none" /><ellipse cx="111" cy="114" rx="6" ry="7" fill={ink} stroke="none" /></>}
        <path d="M79 125 Q84 130 89 125 L89 135 Q84 145 79 135Z" fill="#ED8E9E" strokeWidth="2" />
        <path d="M76 122 Q78 127 81 125 M87 125 Q91 127 93 122" strokeWidth="2" />
      </>}
    </g>
  );
}

function PoutingPanda({ angry }: { angry: boolean }) {
  const reducedMotion = useReducedMotion();
  const ink = "#60382F";

  return (
    <g>
      <ellipse cx="160" cy="224" rx="72" ry="9" fill="#EAC2C9" opacity="0.4" />
      <motion.g key={angry ? "angry" : "sulking"} stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ transformOrigin: "160px 221px" }} animate={reducedMotion ? undefined : angry ? { x: [0, -2, 2, -2, 2, 0, 0], y: [0, 0, -3, 0, -2, 0, 0] } : { rotate: [0, -3, -3, 0, 0], x: [0, -2, -2, 0, 0] }} transition={{ duration: angry ? 2.4 : 3.6, repeat: Infinity, ease: "easeInOut" }}>
        <path d="M111 140 Q93 154 97 190 L100 211 Q96 224 110 226 Q119 228 125 217 Q160 223 194 217 Q200 230 212 225 Q224 222 218 210 L222 171 Q223 153 208 142Z" fill="#FFFEFC" />
        <path d="M101 215 Q100 227 112 227 Q122 227 125 217 M194 217 Q202 231 214 224 L217 215" fill={ink} />
        <circle cx="103" cy="43" r="19" fill={ink} />
        <circle cx="219" cy="45" r="19" fill={ink} />
        <path d="M67 110 C63 66 89 26 154 25 C218 22 251 59 253 111 C261 155 226 171 162 170 C99 170 62 158 67 110Z" fill="#FFFEFC" />
        <ellipse cx="101" cy="44" rx="18" ry="20" transform="rotate(25 101 44)" fill={ink} stroke="none" />
        <ellipse cx="222" cy="46" rx="18" ry="20" transform="rotate(-20 222 46)" fill={ink} stroke="none" />
        <ellipse cx="102" cy="143" rx="18" ry="15" fill="#F8B8B7" stroke="none" />
        <ellipse cx="224" cy="143" rx="18" ry="15" fill="#F8B8B7" stroke="none" />
        {angry ? <>
          <path d="M132 106 l8 5 M187 110 l8 -5" strokeWidth="4" />
          <circle cx="132" cy="127" r="7" fill={ink} stroke="none" />
          <circle cx="194" cy="127" r="7" fill={ink} stroke="none" />
        </> : <>
          <path d="M132 115 l6 3 M187 118 l7 -3 M128 128 l13 1 M185 129 l13 -1" strokeWidth="3.5" />
        </>}
        <path d="M157 134 l-2 6 q7 -5 13 0 l-2 -6" fill="none" strokeWidth="2.5" />
        <path d="M114 178 Q137 180 162 191 Q179 195 195 189 M205 177 Q186 179 164 191 Q148 198 137 193" fill="none" strokeWidth="3" />
      </motion.g>
      {!angry && <motion.g aria-hidden="true" stroke={ink} strokeWidth="2.5" strokeLinecap="round" fill="none" animate={reducedMotion ? undefined : { x: [0, -4, 0], opacity: [0.2, 0.8, 0.2] }} transition={{ duration: 2.2, repeat: Infinity }}><path d="M48 135 Q36 137 38 129 M46 144 Q29 148 27 138" /></motion.g>}
    </g>
  );
}
