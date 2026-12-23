// The hero picture: a vintage washer with laundry tumbling inside. Decorative only.
export default function Washer() {
    return (<svg className="washer" viewBox="0 0 400 460" aria-hidden="true">
        <g stroke="#000" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
            <path d="M78 430v16M322 430v16" strokeWidth="18" />
            <rect x="43" y="33" width="314" height="400" rx="26" fill="#fff" />
            <path d="M43 113V59a26 26 0 0 1 26-26h262a26 26 0 0 1 26 26v54z" fill="#ee7f37" />
            <rect x="67" y="55" width="104" height="36" rx="8" fill="#fff" />
            <path d="M83 73h72" strokeWidth="4" strokeDasharray="1 11" />
            <circle cx="318" cy="73" r="20" fill="#fff" />
            <path d="M318 73l9-11" />
            <circle cx="264" cy="73" r="9" fill="#bee3db" />
            <circle cx="228" cy="73" r="9" fill="#fff" />
            <circle cx="200" cy="272" r="126" fill="#bee3db" />
            <circle cx="200" cy="272" r="98" fill="#fff" />
        </g>
        <clipPath id="washer-door"><circle cx="200" cy="272" r="95" /></clipPath>
        <g clipPath="url(#washer-door)">
            <path d="M90 275c28-22 52-22 80 0s52 22 80 0 40-18 60-8v120H90z" fill="#8fd0c3" />
            <g className="washer-load" stroke="#000" strokeWidth="5" strokeLinejoin="round">
                <path d="M150 208l22-12c6 12 22 12 28 0l22 12 14 28-20 9-6-10v44h-48v-44l-6 10-20-9z" fill="#ee7f37" />
                <path d="M222 268h28v34l24 20c10 9-2 28-16 20l-36-24z" fill="#fff" />
                <path d="M222 280h28" />
                <path d="M132 296l44 8-6 42-46-8z" fill="#ffbf69" />
                <path d="M130 308l44 8" />
            </g>
        </g>
        <g fill="none" stroke="#000" strokeLinecap="round">
            <circle cx="200" cy="272" r="98" strokeWidth="6" />
            <rect x="314" y="252" width="20" height="40" rx="8" fill="#fff" strokeWidth="6" />
        </g>
        <g fill="#fff" stroke="#000" strokeWidth="5">
            <circle cx="374" cy="150" r="20" />
            <circle cx="350" cy="112" r="10" />
            <circle cx="26" cy="356" r="16" />
            <circle cx="46" cy="318" r="8" />
        </g>
    </svg>);
}
