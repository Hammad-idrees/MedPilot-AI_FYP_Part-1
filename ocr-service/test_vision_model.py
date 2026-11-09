import vision_model


def test_html_and_markdown_output_preserve_rows():
    assert vision_model._plain_lines(
        "<table><tr><td>Hemoglobin</td><td>13.2</td><td>g/dL</td></tr></table>"
    ) == ["Hemoglobin 13.2 g/dL"]
    assert vision_model._plain_lines("Test | Value\n--- | ---\nWBC | 6.1") == [
        "Test Value",
        "WBC 6.1",
    ]


def test_adapter_words_do_not_invent_confidence_and_parse_as_a_row():
    words = vision_model.text_to_words("Hemoglobin | 13.2 | g/dL | 12.0 - 16.0")
    assert words and all("conf" not in word for word in words)
