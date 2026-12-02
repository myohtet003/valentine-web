import { motion, useReducedMotion } from "framer-motion";

export function BearCouple({ upset, delighted }: { upset: boolean; delighted: boolean }) {
  const reducedMotion = useReducedMotion();
  return (
    <svg viewBox="0 0 320 240" role="img" aria-label={upset ? "Dudu comforting a pouting Bubu" : "Bubu and Dudu holding hands"} className="mx-auto w-full max-w-[320px] overflow-visible">
      <ellipse cx="160" cy="220" rx="115" ry="12" fill="#EAC2C9" opacity="0.4" />
      <motion.g animate={reducedMotion ? undefined : { y: [0, -4, 0] }} transition={{ duration: 3.4, repeat: Infinity }}>
        <Bear panda={false} upset={false} delighted={delighted} />
      </motion.g>
      <motion.g animate={{ x: upset ? 12 : -5, rotate: upset ? 5 : -4, y: reducedMotion ? 0 : [0, -3, 0] }} style={{ transformOrigin: "225px 210px" }} transition={{ x: { duration: reducedMotion ? 0 : 0.5 }, rotate: { duration: reducedMotion ? 0 : 0.5 }, y: { duration: 3.4, repeat: Infinity, delay: 0.25 } }}>
        <g transform="translate(146 0)"><Bear panda upset={upset} delighted={delighted} /></g>
      </motion.g>
      <motion.g animate={reducedMotion ? undefined : { scale: [1, 1.12, 1], y: [0, -5, 0] }} transition={{ duration: 1.7, repeat: Infinity }} style={{ transformOrigin: "161px 150px" }}>
        <path d="M160 175 C146 166 151 158 160 164 C169 158 174 166 160 175Z" fill="#E68096" stroke="#783F38" strokeWidth="1.5" />
      </motion.g>
      {[0, 1, 2].map((index) => <motion.text key={index} x={92 + index * 66} y={40 - (index % 2) * 14} fontSize={index === 1 ? 23 : 15} fill="#D87794" animate={reducedMotion ? undefined : { y: [0, -12, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 2.6, delay: index * 0.6, repeat: Infinity }}>♡</motion.text>)}
    </svg>
  );
}

function Bear({ panda, upset, delighted }: { panda: boolean; upset: boolean; delighted: boolean }) {
  const color = panda ? "#FFFEFC" : "#DCA68A";
  const ink = "#60382F";
  return (
    <g stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M47 144 Q29 149 25 164 Q24 175 40 171 L38 191 Q24 218 44 215 L66 210 Q83 219 105 212 Q117 231 129 218 Q135 211 127 196 L130 173 Q147 181 149 169 Q150 154 127 146Z" fill={color} />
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
