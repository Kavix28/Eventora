package com.eventora.registration;

import com.eventora.event.RegistrationFormField;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class CsvExportHelper {

    private CsvExportHelper() {
    }

    public static String buildCsv(List<RegistrationFormField> activeFields, List<Registration> registrations) {
        LinkedHashMap<String, String> dynamicColumns = new LinkedHashMap<>();
        for (RegistrationFormField field : activeFields) {
            dynamicColumns.put(field.getFieldKey(), field.getLabel());
        }
        for (Registration reg : registrations) {
            for (RegistrationAnswer ans : reg.getAnswers()) {
                dynamicColumns.putIfAbsent(ans.getFieldKey(), ans.getFieldLabelSnapshot());
            }
        }

        List<String> headers = new ArrayList<>();
        headers.add("Registration ID");
        headers.add("Ticket Category");
        headers.add("Attendee Name");
        headers.add("Attendee Email");
        headers.add("Attendee Phone");
        headers.add("Email Status");
        headers.add("Registered At (UTC)");
        headers.addAll(dynamicColumns.values());

        StringBuilder sb = new StringBuilder();
        appendRow(sb, headers);

        for (Registration reg : registrations) {
            Map<String, Object> answerMap = new LinkedHashMap<>();
            for (RegistrationAnswer ans : reg.getAnswers()) {
                answerMap.put(ans.getFieldKey(), ans.getValue());
            }

            List<String> row = new ArrayList<>();
            row.add(reg.getRegistrationCode());
            row.add(reg.getTicketCategoryName());
            row.add(reg.getAttendeeName());
            row.add(reg.getAttendeeEmail());
            row.add(reg.getAttendeePhone());
            row.add(reg.getEmailStatus().name());
            row.add(reg.getRegisteredAt() != null ? reg.getRegisteredAt().toString() : "");
            for (String key : dynamicColumns.keySet()) {
                row.add(formatValue(answerMap.get(key)));
            }
            appendRow(sb, row);
        }
        return sb.toString();
    }

    public static String sanitizeFormula(String value) {
        if (value == null || value.isEmpty()) {
            return "";
        }
        char first = value.charAt(0);
        if (first == '=' || first == '+' || first == '-' || first == '@' || first == '\t' || first == '\r') {
            return "'" + value;
        }
        return value;
    }

    private static void appendRow(StringBuilder sb, List<String> cells) {
        for (int i = 0; i < cells.size(); i++) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append(escapeCsvCell(sanitizeFormula(cells.get(i))));
        }
        sb.append("\r\n");
    }

    private static String escapeCsvCell(String cell) {
        boolean needsQuotes = cell.indexOf(',') >= 0
                || cell.indexOf('"') >= 0
                || cell.indexOf('\n') >= 0
                || cell.indexOf('\r') >= 0;
        if (!needsQuotes) {
            return cell;
        }
        return "\"" + cell.replace("\"", "\"\"") + "\"";
    }

    private static String formatValue(Object val) {
        if (val == null) {
            return "";
        }
        if (val instanceof List<?> list) {
            return String.join("; ", list.stream().map(String::valueOf).toList());
        }
        return String.valueOf(val);
    }
}
