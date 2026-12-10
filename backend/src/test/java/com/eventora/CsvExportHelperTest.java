package com.eventora;

import com.eventora.event.FieldType;
import com.eventora.event.RegistrationFormField;
import com.eventora.event.TicketCategory;
import com.eventora.registration.CsvExportHelper;
import com.eventora.registration.EmailStatus;
import com.eventora.registration.Registration;
import com.eventora.registration.RegistrationAnswer;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CsvExportHelperTest {

    @Test
    void sanitizesFormulaInjectionAndEscapesQuotes() {
        assertThat(CsvExportHelper.sanitizeFormula("=CMD('calc')")).isEqualTo("'=CMD('calc')");
        assertThat(CsvExportHelper.sanitizeFormula("+1234")).isEqualTo("'+1234");
        assertThat(CsvExportHelper.sanitizeFormula("-1+1")).isEqualTo("'-1+1");
        assertThat(CsvExportHelper.sanitizeFormula("@SUM(A1:A2)")).isEqualTo("'@SUM(A1:A2)");
        assertThat(CsvExportHelper.sanitizeFormula("Alice, \"Bob\"")).isEqualTo("Alice, \"Bob\"");
    }

    @Test
    void buildsDynamicColumnsAndHistoricalSnapshots() {
        RegistrationFormField activeField = new RegistrationFormField();
        activeField.setFieldKey("full_name");
        activeField.setLabel("Participant Name");
        activeField.setFieldType(FieldType.SHORT_TEXT);

        TicketCategory cat = new TicketCategory();
        cat.setName("VIP");

        Registration reg = new Registration();
        reg.setRegistrationCode("EVT-1234ABCD");
        reg.setTicketCategory(cat);
        reg.setTicketCategoryName("VIP");
        reg.setAttendeeName("=1+1");
        reg.setAttendeeEmail("user@example.com");
        reg.setAttendeePhone("+91 99999 00000");
        reg.setEmailStatus(EmailStatus.SENT);

        RegistrationAnswer currentAnswer = new RegistrationAnswer();
        currentAnswer.setFieldKey("full_name");
        currentAnswer.setFieldLabelSnapshot("Full Name");
        currentAnswer.setFieldType("SHORT_TEXT");
        currentAnswer.setValue("=1+1");

        RegistrationAnswer deletedAnswer = new RegistrationAnswer();
        deletedAnswer.setFieldKey("legacy_track");
        deletedAnswer.setFieldLabelSnapshot("Legacy Track");
        deletedAnswer.setFieldType("CHECKBOX");
        deletedAnswer.setValue(List.of("AI", "Web"));

        reg.addAnswer(currentAnswer);
        reg.addAnswer(deletedAnswer);

        String csv = CsvExportHelper.buildCsv(List.of(activeField), List.of(reg));

        assertThat(csv).contains("Registration ID,Ticket Category,Attendee Name");
        assertThat(csv).contains("Participant Name,Legacy Track");
        assertThat(csv).contains("'=1+1");
        assertThat(csv).contains("AI; Web");
    }
}
