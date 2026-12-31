import React from "react";
export default function ErrorText({ text }) {
  return text ? <p role="alert">{text}</p> : null;
}
